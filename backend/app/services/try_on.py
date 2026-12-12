"""Virtual try-on: put the user's photo into one of the lookbook outfits.

The image is made by Google's Gemini image model (REST API). Nothing is
stored: the user's photo is sent to the model and the result is returned.
"""

from __future__ import annotations

import base64
import binascii
import re
from pathlib import Path

import httpx

LOOKS_DIR = Path(__file__).resolve().parent.parent / "looks"
LOOKS = {
    "emerald": "emerald.jpg",
    "olive": "olive.jpg",
    "rose": "rose.jpg",
    "shopping": "shopping.jpg",
    "lace": "lace.jpg",
    "budapest": "budapest.jpg",
    "navy": "navy.jpg",
    "burgundy": "burgundy.jpg",
    "trench": "trench.jpg",
    "golden": "golden.jpg",
    "check": "check.jpg",
    "taupe": "taupe.jpg",
    "teddy": "teddy.jpg",
    "denim": "denim.jpg",
    "tweed": "tweed.jpg",
    "mocha": "mocha.jpg",
    "pastel": "pastel.jpg",
    "plaid": "plaid.jpg",
    "knit": "knit.jpg",
    "offshoulder": "offshoulder.jpg",
    "totalblack": "totalblack.jpg",
    "creamfur": "creamfur.jpg",
    "chocofur": "chocofur.jpg",
    "olivewine": "olivewine.jpg",
    "totalchoco": "totalchoco.jpg",
    "denimolive": "denimolive.jpg",
    "argyle": "argyle.jpg",
    "bluecoat": "bluecoat.jpg",
    "longfur": "longfur.jpg",
    "clover": "clover.jpg",
    "furjeans": "furjeans.jpg",
    "camelfur": "camelfur.jpg",
    "greycoat": "greycoat.jpg",
}
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_PHOTO_BYTES = 8 * 1024 * 1024
API_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

PROMPT = (
    "Image 1 is a photo of a real person. Image 2 is a fashion photo showing an outfit. "
    "Create one photorealistic full-body fashion photo of the person from Image 1 wearing "
    "the complete outfit from Image 2: every garment, its colour, fabric and fit, the shoes "
    "and the accessories. Keep the person's face, skin tone, hair, age and identity exactly as "
    "in Image 1. Keep their real body exactly as it is: the same height, weight, proportions, "
    "bust, waist, hips, belly and legs. Never slim, reshape or idealise the body; fit and drape "
    "every garment naturally on this body, sized for it. Use the setting, light and camera "
    "framing of Image 2, with a "
    "natural walking or standing pose. Vertical 9:16 frame, head to toe in view. Replace any "
    "brand logos on bags or clothing with plain unbranded hardware. No text, no watermark."
)


class TryOnError(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


_DATA_URL = re.compile(r"^data:(?P<mime>[\w/+.-]+);base64,(?P<data>.+)$", re.S)


def decode_photo(data_url: str) -> tuple[str, bytes]:
    match = _DATA_URL.match(data_url.strip())
    if not match:
        raise TryOnError(400, "bad_photo", "Photo must be a base64 data URL.")
    mime = match["mime"].lower()
    if mime not in ALLOWED_TYPES:
        raise TryOnError(400, "bad_photo", "Photo must be JPEG, PNG or WebP.")
    try:
        raw = base64.b64decode(match["data"], validate=True)
    except (binascii.Error, ValueError) as exc:
        raise TryOnError(400, "bad_photo", "Photo is not valid base64.") from exc
    if len(raw) > MAX_PHOTO_BYTES:
        raise TryOnError(413, "photo_too_large", "Photo is larger than 8 MB.")
    return mime, raw


def look_image(look_id: str) -> bytes:
    name = LOOKS.get(look_id)
    if not name:
        raise TryOnError(404, "unknown_look", f"Unknown look '{look_id}'.")
    return (LOOKS_DIR / name).read_bytes()


MODEL_HEIGHT_CM = 175


def build_prompt(height_cm: int | None = None, size: str | None = None) -> str:
    """The base instruction plus, when given, the person's real height and usual size."""
    extra = []
    if height_cm:
        extra.append(
            f"The person in Image 1 is {height_cm} cm tall; the model in Image 2 is about {MODEL_HEIGHT_CM} cm tall. "
            f"Scale every garment to a {height_cm} cm body: hems, sleeves, coat and skirt lengths and trouser breaks "
            "must fall where they really would on this person (longer relative to the body on a shorter person, "
            "shorter on a taller one). Do not change the person's height or proportions to match the model."
        )
    if size:
        extra.append(
            f"The person usually wears clothing size {size}; show each garment in that size, fitted and draped "
            "naturally on their body."
        )
    return " ".join([PROMPT, *extra])


def build_payload(photo_mime: str, photo: bytes, look: bytes, prompt: str = PROMPT) -> dict:
    return {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": photo_mime, "data": base64.b64encode(photo).decode()}},
                    {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(look).decode()}},
                ]
            }
        ],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": "9:16"},
        },
    }


def extract_image(body: dict) -> str:
    for candidate in body.get("candidates") or []:
        for part in (candidate.get("content") or {}).get("parts") or []:
            blob = part.get("inlineData") or part.get("inline_data")
            if blob and blob.get("data"):
                mime = blob.get("mimeType") or blob.get("mime_type") or "image/png"
                return f"data:{mime};base64,{blob['data']}"
    reason = ""
    if body.get("promptFeedback", {}).get("blockReason"):
        reason = body["promptFeedback"]["blockReason"]
    elif body.get("candidates"):
        reason = body["candidates"][0].get("finishReason", "")
    raise TryOnError(422, "no_image", f"The model returned no image{': ' + reason if reason else ''}.")


class TryOnService:
    def __init__(self, api_key: str, model: str, timeout: float = 120.0, transport: httpx.BaseTransport | None = None) -> None:
        self.api_key = api_key
        self.model = model
        self.timeout = timeout
        self.transport = transport

    def generate(self, look_id: str, photo_data_url: str, height_cm: int | None = None, size: str | None = None) -> str:
        if not self.api_key:
            raise TryOnError(503, "not_configured", "Image generation is not configured (GEMINI_API_KEY).")
        look = look_image(look_id)
        mime, photo = decode_photo(photo_data_url)
        payload = build_payload(mime, photo, look, build_prompt(height_cm, size))
        try:
            with httpx.Client(timeout=self.timeout, transport=self.transport) as client:
                response = client.post(
                    API_URL.format(model=self.model),
                    headers={"x-goog-api-key": self.api_key},
                    json=payload,
                )
        except httpx.HTTPError as exc:
            raise TryOnError(502, "provider_unreachable", "Could not reach the image model.") from exc
        if response.status_code == 429:
            if "quota" in response.text.lower():
                raise TryOnError(429, "quota_exceeded", "Image model quota is used up; check billing for the Gemini API key.")
            raise TryOnError(429, "rate_limited", "Too many requests, try again in a minute.")
        if response.status_code >= 400:
            raise TryOnError(502, "provider_error", f"Image model error {response.status_code}.")
        return extract_image(response.json())

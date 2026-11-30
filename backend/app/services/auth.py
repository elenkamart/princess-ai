"""Passwordless login: a 6-digit code sent by email, exchanged for a session token."""

from __future__ import annotations

import hashlib
import hmac
import logging
import re
import secrets
import time

import httpx

from app.services.store import Store

log = logging.getLogger("princess.auth")

CODE_TTL = 10 * 60
SESSION_TTL = 180 * 24 * 3600
MAX_CODES_PER_HOUR = 5
MAX_ATTEMPTS = 5
EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]{1,255}\.[^@\s]{2,}$")

SUBJECT = "Princess AI — your login code / kod logowania / код входа"
BODY = "Your Princess AI code: {code}\nTwój kod Princess AI: {code}\nВаш код Princess AI: {code}\n\nIt expires in 10 minutes."


class AuthError(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


def normalize_email(email: str) -> str:
    email = (email or "").strip().lower()
    if not EMAIL_RE.match(email):
        raise AuthError(400, "bad_email", "Enter a valid email address.")
    return email


def _hash(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def new_session(store: Store, email: str) -> str:
    token = secrets.token_urlsafe(32)
    store.ensure_account(email)
    store.save_session(_hash(token), email, SESSION_TTL)
    return token


def session_email(store: Store, token: str | None) -> str | None:
    return store.session_email(_hash(token)) if token else None


def logout(store: Store, token: str) -> None:
    store.delete_session(_hash(token))


class EmailSender:
    """Sends the code with Resend. Without a key it only logs (local development)."""

    def __init__(self, api_key: str, sender: str, transport: httpx.BaseTransport | None = None) -> None:
        self.api_key, self.sender, self.transport = api_key, sender, transport

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    def send_code(self, email: str, code: str) -> None:
        if not self.api_key:
            log.warning("RESEND_API_KEY is not set; login code for %s is %s", email, code)
            return
        with httpx.Client(timeout=20, transport=self.transport) as client:
            response = client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={"from": self.sender, "to": [email], "subject": SUBJECT, "text": BODY.format(code=code)},
            )
        if response.status_code >= 400:
            raise AuthError(502, "email_failed", "Could not send the email. Try again in a minute.")


def request_code(store: Store, sender: EmailSender, email: str) -> str:
    email = normalize_email(email)
    if store.codes_sent_since(email, int(time.time()) - 3600) >= MAX_CODES_PER_HOUR:
        raise AuthError(429, "too_many_codes", "Too many codes requested. Try again later.")
    code = f"{secrets.randbelow(10**6):06d}"
    store.save_code(email, _hash(email + ":" + code), CODE_TTL)
    sender.send_code(email, code)
    return code


def verify_code(store: Store, email: str, code: str) -> str:
    email = normalize_email(email)
    row = store.login_code(email)
    if not row or row["attempts"] >= MAX_ATTEMPTS:
        raise AuthError(400, "code_expired", "The code has expired. Request a new one.")
    if not hmac.compare_digest(row["code_hash"], _hash(email + ":" + (code or "").strip())):
        store.bump_attempts(row["rowid"])
        raise AuthError(400, "wrong_code", "Wrong code.")
    store.use_code(row["rowid"])
    return new_session(store, email)

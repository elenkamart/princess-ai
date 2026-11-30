from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.api.v1.deps import bearer_token, get_billing, get_sender, get_store
from app.core.config import settings
from app.services import auth
from app.services.billing import PACKS, Billing, BillingError
from app.services.store import Store

router = APIRouter(tags=["account"])


def _error(err: Exception) -> JSONResponse:
    return JSONResponse(status_code=err.status, content={"code": err.code, "detail": err.message})


class CodeRequest(BaseModel):
    email: str = Field(max_length=320)


class CodeVerify(BaseModel):
    email: str = Field(max_length=320)
    code: str = Field(max_length=12)


class CheckoutRequest(BaseModel):
    pack: str = Field(max_length=40)


@router.post("/auth/request-code")
def request_code(body: CodeRequest, store: Store = Depends(get_store), sender: auth.EmailSender = Depends(get_sender)):
    try:
        code = auth.request_code(store, sender, body.email)
    except auth.AuthError as err:
        return _error(err)
    out = {"sent": True}
    # Local development without an email service: show the code so the flow can be tried.
    if not sender.configured and settings.app_env == "development":
        out["dev_code"] = code
    return out


@router.post("/auth/verify")
def verify(body: CodeVerify, store: Store = Depends(get_store)):
    try:
        token = auth.verify_code(store, body.email, body.code)
    except auth.AuthError as err:
        return _error(err)
    email = auth.normalize_email(body.email)
    return {"token": token, "email": email, "credits": store.credits(email)}


@router.post("/auth/logout")
def logout(token: str | None = Depends(bearer_token), store: Store = Depends(get_store)):
    if token:
        auth.logout(store, token)
    return {"ok": True}


@router.get("/me")
def me(token: str | None = Depends(bearer_token), store: Store = Depends(get_store)):
    email = auth.session_email(store, token)
    if not email:
        return JSONResponse(status_code=401, content={"code": "not_logged_in", "detail": "Log in first."})
    return {"email": email, "credits": store.credits(email)}


@router.get("/billing/packs")
def packs():
    return {"packs": [{"id": p.lookup_key, "credits": p.credits, "amount": p.amount_eur_cents, "currency": "eur"} for p in PACKS.values()]}


@router.post("/billing/checkout")
def checkout(body: CheckoutRequest, request: Request, token: str | None = Depends(bearer_token),
             store: Store = Depends(get_store), billing: Billing = Depends(get_billing)):
    base = settings.public_base_url.rstrip("/") or str(request.base_url).rstrip("/")
    try:
        url = billing.create_checkout(body.pack, base, auth.session_email(store, token))
    except BillingError as err:
        return _error(err)
    return {"url": url}


@router.get("/billing/session/{session_id}")
def checkout_return(session_id: str, store: Store = Depends(get_store), billing: Billing = Depends(get_billing)):
    """Return page backup: grant credits if the webhook has not yet, and log the buyer in once."""
    if not session_id.startswith("cs_") or len(session_id) > 255:
        return JSONResponse(status_code=400, content={"code": "bad_session", "detail": "Unknown session."})
    try:
        email = billing.fulfil(session_id)
    except BillingError as err:
        return _error(err)
    except Exception:
        return JSONResponse(status_code=404, content={"code": "bad_session", "detail": "Unknown session."})
    if not email:
        return {"paid": False}
    out = {"paid": True, "email": email, "credits": store.credits(email)}
    if store.claim_token(session_id):
        out["token"] = auth.new_session(store, email)
    return out


@router.post("/billing/webhook", include_in_schema=False)
async def webhook(request: Request, billing: Billing = Depends(get_billing)):
    payload = await request.body()
    try:
        kind = billing.handle_webhook(payload, request.headers.get("stripe-signature"))
    except BillingError as err:
        return _error(err)
    return {"received": kind}

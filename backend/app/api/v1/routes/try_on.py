from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.api.v1.deps import bearer_token, get_store
from app.core.config import settings
from app.schemas.try_on import TryOnRequest, TryOnResponse
from app.services import auth
from app.services.store import Store
from app.services.try_on import LOOKS, TryOnError, TryOnService

router = APIRouter(prefix="/try-on", tags=["try-on"])


def get_service() -> TryOnService:
    return TryOnService(api_key=settings.gemini_api_key, model=settings.try_on_model)


def _error(status: int, code: str, detail: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"code": code, "detail": detail})


@router.get("/looks")
def list_looks() -> dict[str, list[str]]:
    return {"looks": list(LOOKS)}


@router.post("", response_model=TryOnResponse, responses={400: {}, 401: {}, 402: {}, 404: {}, 413: {}, 422: {}, 429: {}, 502: {}, 503: {}})
def try_on(payload: TryOnRequest, token: str | None = Depends(bearer_token), store: Store = Depends(get_store)):
    email = None
    if settings.require_payment:
        email = auth.session_email(store, token)
        if not email:
            return _error(401, "not_logged_in", "Log in or buy a pack first.")
        if not store.spend_credit(email):
            return _error(402, "no_credits", "No try-ons left. Buy a pack to continue.")
    try:
        image = get_service().generate(payload.look_id, payload.photo, payload.height_cm, payload.size)
    except TryOnError as err:
        if email:
            store.add_credits(email, 1)  # a failed generation does not cost a try-on
        return _error(err.status, err.code, err.message)
    except Exception:
        if email:
            store.add_credits(email, 1)
        raise
    return TryOnResponse(look_id=payload.look_id, image=image, credits=store.credits(email) if email else None)

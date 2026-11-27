from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.schemas.try_on import TryOnRequest, TryOnResponse
from app.services.try_on import LOOKS, TryOnError, TryOnService

router = APIRouter(prefix="/try-on", tags=["try-on"])


def get_service() -> TryOnService:
    return TryOnService(api_key=settings.gemini_api_key, model=settings.try_on_model)


@router.get("/looks")
def list_looks() -> dict[str, list[str]]:
    return {"looks": list(LOOKS)}


@router.post("", response_model=TryOnResponse, responses={400: {}, 404: {}, 413: {}, 422: {}, 429: {}, 502: {}, 503: {}})
def try_on(payload: TryOnRequest):
    try:
        image = get_service().generate(payload.look_id, payload.photo)
    except TryOnError as err:
        return JSONResponse(status_code=err.status, content={"code": err.code, "detail": err.message})
    return TryOnResponse(look_id=payload.look_id, image=image)

from fastapi import APIRouter

from app.api.v1.routes import body_analysis, account, princess_mode, style_score, try_on

api_router = APIRouter()
api_router.include_router(body_analysis.router)
api_router.include_router(style_score.router)
api_router.include_router(princess_mode.router)
api_router.include_router(try_on.router)
api_router.include_router(account.router)

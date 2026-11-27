from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Backend MVP for Princess AI personal stylist.",
)

app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False, allow_methods=["*"], allow_headers=["*"])

app.include_router(api_router, prefix=settings.api_v1_prefix)

# The fitting-room web page (../web) is served at /studio when it is present.
_web = Path(settings.web_dir) if settings.web_dir else Path(__file__).resolve().parents[2] / "web"
if (_web / "index.html").is_file():
    app.mount("/studio", StaticFiles(directory=_web, html=True), name="studio")


@app.get("/", tags=["system"])
def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "version": "0.1.0",
        "docs": "/docs",
    }


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    return {"status": "ok"}

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text
from urllib.parse import urlparse

from .admin_routes import router as admin_router
from .auth_routes import router as auth_router
from .coaching_routes import router as coaching_router
from .database import Base, SessionLocal, engine
from .deps import DB, log
from .limits import limiter
from .seed import run_seed
from .training_routes import router as training_router


PROD = os.getenv("ENV", "development") == "production"


logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")


def migrate() -> None:
    """Добавляет колонки, появившиеся после первого релиза, не теряя данных (PostgreSQL)."""
    if engine.dialect.name != "postgresql":
        return
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE exercises ADD COLUMN IF NOT EXISTS code VARCHAR(30)"))
        conn.execute(text("ALTER TABLE pose_analyses ADD COLUMN IF NOT EXISTS hold_s INTEGER NOT NULL DEFAULT 0"))
        conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0"))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    migrate()
    with SessionLocal() as db:
        run_seed(db)
    yield


app = FastAPI(
    title="AI Fitness Trainer API",
    lifespan=lifespan,
    docs_url=None if PROD else "/api/docs",
    openapi_url=None if PROD else "/api/openapi.json",
    redoc_url=None,
)


app.state.limiter = limiter


app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    is_api = request.url.path.startswith("/api/")
    if is_api and request.method not in ("GET", "HEAD", "OPTIONS"):
        origin = request.headers.get("origin")
        if origin and urlparse(origin).hostname != request.url.hostname:
            log.warning("blocked cross-origin %s %s from %s", request.method, request.url.path, origin)
            return JSONResponse({"detail": "Cross-origin request blocked"}, status_code=403)
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault("Cross-Origin-Resource-Policy", "same-origin")
    if is_api:
        response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.exception_handler(Exception)
async def unhandled_error(request: Request, exc: Exception):
    log.exception("unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse({"detail": "Internal error"}, status_code=500)


@app.get("/api/health")
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"ok": True}


app.include_router(auth_router)
app.include_router(training_router)
app.include_router(coaching_router)
app.include_router(admin_router)

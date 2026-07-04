"""FastAPI application factory.

Wires together the modular monolith: core middleware/handlers plus each domain
module's router (auth, users, health, ...). New modules are mounted here as they
land — no module imports another module's internals.
"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import settings
from .core.exceptions import register_exception_handlers
from .core.logging import configure_logging, get_logger
from .core.redis import close_redis
from .modules.auth.api.router import router as auth_router
from .modules.health.router import router as health_router
from .modules.users.api.router import router as users_router

log = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    log.info("api.startup", env=settings.app_env, prefix=settings.api_v1_prefix)
    yield
    await close_redis()
    log.info("api.shutdown")


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.project_name,
        version="0.1.0",
        description=(
            "AI-powered investment decision-support for XTB stocks & ETFs. "
            "This API never executes trades — it produces explainable analysis "
            "and recommendations only."
        ),
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    # Health lives at the root; everything else under the versioned prefix.
    app.include_router(health_router)

    api = APIRouter(prefix=settings.api_v1_prefix)
    api.include_router(auth_router)
    api.include_router(users_router)
    app.include_router(api)

    return app


app = create_app()

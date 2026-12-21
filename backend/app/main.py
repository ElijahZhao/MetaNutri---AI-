from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from contextlib import asynccontextmanager
import logging

from app.core.config import settings
from app.core.rate_limit import RateLimitMiddleware
from app.db.session import engine, Base
from app.services.seed_data import seed_foods
from app.api import auth, users, food, genomic, microbiome, metabolomics, recommendation, predict, datasets, import_export, nutrition_alerts

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database tables initialized successfully")
    except Exception:
        # Never block startup on the database. If it is unreachable when the
        # container boots, the process still has to come up: /healthz must keep
        # answering 200 so the platform and the keep-alive timer leave the
        # instance alone, and /health reports the failure as 503 readiness.
        logger.exception("Database initialization failed; starting in degraded mode")
    try:
        await seed_foods()
        logger.info("Food seed data ensured (idempotent)")
    except Exception:
        logger.exception("Food seed failed (continuing)")
    yield
    try:
        await engine.dispose()
    except Exception:
        pass


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=settings.DESCRIPTION,
    lifespan=lifespan
)

_DEFAULT_CORS_ORIGINS = [
    "https://meta-nutri-ai.vercel.app",
    "http://localhost:3000",
    "http://localhost:3001",
]

# Added before CORS on purpose: Starlette treats the last-added middleware as
# the outermost layer, so CORS ends up wrapping the limiter and 429 responses
# still carry the Access-Control-* headers the browser needs to read them.
app.add_middleware(RateLimitMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins or _DEFAULT_CORS_ORIGINS,
    # Vercel serves every deployment (production, previews, branch/alias URLs) from a
    # distinct *.vercel.app subdomain. Whitelisting only the production alias makes
    # login silently fail with a CORS error on any other URL, so allow them all.
    allow_origin_regex=r"^https://([a-z0-9-]+\.)*vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(food.router)
app.include_router(genomic.router)
app.include_router(microbiome.router)
app.include_router(recommendation.router)
app.include_router(predict.router)
app.include_router(metabolomics.router)
app.include_router(datasets.router)
app.include_router(import_export.router)
app.include_router(nutrition_alerts.router)


@app.get("/healthz")
async def liveness():
    """Process-level liveness for uptime pings.

    Deliberately does not touch the database: a keep-alive request must not fail
    because the pooler is waking up, otherwise the pinger records a failed run
    and can stop the service from being kept warm. Use /health for readiness.
    """
    return {"status": "ok"}


@app.get("/health")
async def health_check():
    db_status = "not_tested"
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception:
        # /health is public: never expose driver/connection details to callers.
        # Log the full error server-side and report only a generic status.
        db_status = "error"
        logger.exception("Health check: database probe failed")

    healthy = db_status == "ok"
    return JSONResponse(
        status_code=200 if healthy else 503,
        content={
            "status": "ok" if healthy else "degraded",
            "service": settings.PROJECT_NAME,
            "database": db_status,
        },
    )

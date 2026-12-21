FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .

# Drop root (the frontend image already does). The API serves HTTP only, but the
# sqlite fallback (sqlite+aiosqlite:///./metanutri.db) would create its file in
# /app, so the unprivileged user is given ownership of the working directory.
RUN groupadd --system --gid 1001 appuser \
    && useradd --system --uid 1001 --gid appuser --home-dir /app --shell /usr/sbin/nologin appuser \
    && chown -R appuser:appuser /app

USER appuser

# Render/Railway assign a dynamic port via $PORT; fall back to 8000 locally.
EXPOSE 8000

# Migrate with a few retries, then start uvicorn regardless: a database that is
# briefly unreachable must not keep the process from coming up. Readiness is
# reported by /health (503 when the DB is down), liveness by /healthz (always
# 200). Blocking startup on the database used to take the whole service down.
CMD ["sh", "-c", "for i in 1 2 3; do alembic upgrade head && break; echo \"alembic upgrade failed (attempt $i/3), retrying in 5s\"; sleep 5; done; exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]

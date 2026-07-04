# Smart Investment Advisor AI for XTB

An AI-powered investment **decision-support** platform for stocks and ETFs available on XTB.
It analyzes markets, computes technical and quantitative analytics, and produces **explainable**
recommendations (`Strong Buy` → `Strong Sell`) with confidence, risk level and entry/exit levels —
**it never executes trades**. The final decision always stays with the investor.

> Full blueprint: [`PLAN.md`](PLAN.md) · Master spec: `D:\MarkDown\CONTEXT.md`

---

## Status

**Phase 0 — Foundations** (in progress). What works today:

- Monorepo scaffold (`apps/api`, `apps/web`, `workers`, `ml`, `infra`, `docs`).
- FastAPI modular-monolith backend with health checks and a working **auth** module
  (register / login / refresh / me) using JWT access tokens + rotating refresh tokens.
- React + Vite + TypeScript + Tailwind frontend shell with a Bloomberg/TradingView-inspired dark theme.
- Docker Compose dev stack (PostgreSQL + TimescaleDB, Redis, API, Web).
- Alembic migrations and a first schema for the identity & access domain.
- GitHub Actions CI skeleton.

See the roadmap in [`PLAN.md`](PLAN.md#14-delivery-roadmap).

---

## Repository layout

```
apps/
  api/        FastAPI modular monolith (DDD modules under src/modules/*)
  web/        React + Vite + TypeScript + Tailwind SPA
workers/      Celery workers (ingestion, analytics, ml, sentiment, alerts) — later phases
ml/           Research, pipelines, backtests, model code — later phases
packages/     Shared code (OpenAPI-generated client, shared types)
infra/        docker/, terraform/, k8s/
docs/         Blueprint deliverables (requirements, architecture, schema, ...)
```

---

## Quick start

### Option A — Docker (everything)

```bash
cp .env.example .env
docker compose up --build
```

- API:  http://localhost:8000  (docs at `/docs`)
- Web:  http://localhost:5173
- Postgres: localhost:5432 · Redis: localhost:6379

### Option B — Run services locally

**Backend** (from `apps/api`):

```bash
python -m venv .venv
# Windows PowerShell:  .venv\Scripts\Activate.ps1
# bash:                source .venv/bin/activate
pip install -e ".[dev]"
alembic upgrade head            # uses DATABASE_URL (defaults to local sqlite)
uvicorn src.main:app --reload
```

**Frontend** (from `apps/web`):

```bash
npm install
npm run dev
```

By default the backend runs against a local SQLite database so you can boot it with zero
infrastructure. Point `DATABASE_URL` at Postgres (see `.env.example`) to use the real stack.

---

## Testing

```bash
# Backend
cd apps/api && pytest

# Frontend
cd apps/web && npm run test
```

---

## Principles (see PLAN.md §2)

1. **Decision support only** — no order-execution code exists anywhere in this repo.
2. Universe limited to **XTB stocks and ETFs**.
3. **Explainability** before black boxes.
4. **Risk management** before naive return maximization.

## License

Proprietary — all rights reserved (subject to change).

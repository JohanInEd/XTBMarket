# Advisor API

FastAPI modular-monolith backend for the Smart Investment Advisor.

## Layout

```
src/
  core/                 config, database, security, logging, exceptions, redis
  db/base.py            model registry for Alembic / create_all
  modules/
    auth/               register / login / refresh / logout  (domain·application·infrastructure·api)
    users/              /users/me + investment profile
    health/             liveness & readiness
alembic/                migrations (async env)
tests/                  pytest suite (runs on SQLite, no infra needed)
```

## Develop

```bash
python -m venv .venv && source .venv/bin/activate    # or .venv\Scripts\Activate.ps1
pip install -e ".[dev]"
alembic upgrade head
uvicorn src.main:app --reload
pytest
```

Defaults to a local SQLite database; set `DATABASE_URL` to use Postgres.
See the root [`PLAN.md`](../../PLAN.md) for architecture and roadmap.

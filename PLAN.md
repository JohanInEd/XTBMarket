# Smart Investment Advisor AI for XTB — Build Plan

> Derived from the master context at `D:\MarkDown\CONTEXT.md`.
> Status: **Draft v1 — planning only, no code yet** · Date: 2026-07-04

---

## 1. Executive Summary

A web platform that acts as an AI-powered investment *copilot* for stocks and ETFs available on XTB. It ingests market, fundamental, macro and sentiment data; computes technical and quantitative analytics; and produces explainable recommendations (`Strong Buy` → `Strong Sell`) with confidence, risk level, entry/exit/stop levels and a natural-language rationale — **always leaving execution to the human investor**.

Build strategy in one paragraph: start as a **modular monolith with service-ready boundaries** (not day-one microservices), ship an **explainable rule-based signal engine before any ML**, layer ML and deep-learning forecasting on top once the data pipeline and backtesting infrastructure are trustworthy, and grow infrastructure from Docker Compose → single cloud environment → Kubernetes only when scale demands it. MVP (market data + technical analysis + rule-based signals + portfolio analytics) lands at the end of Phase 2; full AI recommendations at the end of Phase 3.

---

## 2. Non-Negotiable Constraints

1. **Decision support only.** The system never executes trades. No order endpoints exist anywhere in the codebase — this is enforced by design, not by configuration.
2. **Universe:** only stocks and ETFs tradable on XTB. Forex, crypto, commodities and non-equity CFDs are out of scope.
3. **Explainability first.** Every recommendation must be traceable to the indicators, model outputs and sentiment inputs that produced it.
4. **Risk management before return maximization.** Risk score, drawdown and volatility are first-class outputs, not afterthoughts.
5. **Signals:** 6 levels (`Strong Buy`, `Buy`, `Hold`, `Wait`, `Sell`, `Strong Sell`) × 3 horizons (short/medium/long) × 6 user profiles (Conservative, Moderate, Aggressive, Beginner, Experienced, Professional).

---

## 3. Key Architecture Decisions (ADRs)

Each decision states the choice, the alternatives considered, and why — as required by the context.

| # | Decision | Alternatives considered | Rationale |
|---|----------|------------------------|-----------|
| AD-01 | **Modular monolith first**, extract microservices later | Microservices from day 1; serverless | The spec asks for microservices, but for a small team a day-one microservice mesh multiplies DevOps cost and slows iteration. We keep DDD module boundaries (auth, market-data, analysis, recommendations, portfolio, alerts, chat) inside one FastAPI app + separate Celery workers, communicating through events (Redis Streams). Extraction later is a deployment change, not a rewrite. Scalability impact: workers already scale horizontally; the API scales behind Nginx. |
| AD-02 | **PostgreSQL + TimescaleDB extension** for OHLCV time series | InfluxDB, ClickHouse, plain Postgres | One database engine for transactional + time-series data (hypertables, compression, continuous aggregates) keeps ops simple and SQLAlchemy-compatible. ClickHouse becomes attractive only at institutional tick volumes. |
| AD-03 | **PyTorch as the single DL framework**; scikit-learn + XGBoost as primary ML | TensorFlow (also listed in spec), both at once | Maintaining two DL frameworks doubles cost for zero product value. PyTorch has the stronger ecosystem for time-series transformers and FinBERT-style NLP models. Classic ML (XGBoost) ships first anyway because it is cheaper to train, easier to explain (SHAP), and usually beats DL on tabular financial features. |
| AD-04 | **Zustand + React Query** for frontend state | Redux Toolkit (spec offered both) | Server state (quotes, candles, recommendations) belongs in React Query's cache; the remaining client state (layout, selections, theme) is small — Zustand covers it with a fraction of Redux's boilerplate. |
| AD-05 | **TradingView *Lightweight Charts*** (open source) for MVP charting | Full TradingView Charting Library; Recharts only; Highcharts Stock | The full Charting Library requires a license application and approval from TradingView — a schedule risk. Lightweight Charts is Apache-2.0, purpose-built for candlesticks/overlays, and we can upgrade later. Recharts stays for analytics dashboards (allocation, correlation, P/L). |
| AD-06 | **vectorbt** for backtesting; **TA-Lib inside Docker** with **pandas-ta as dev fallback** | Backtrader (aging, slow maintenance), Zipline (abandoned) | vectorbt's vectorized engine tests thousands of parameter combinations fast — essential for validating signal rules. TA-Lib is a C library that is painful to build on Windows; we compile it in the Docker image and allow pandas-ta locally so Windows devs aren't blocked. |
| AD-07 | **Rule-based, explainable signal engine v1 before ML** | Jump straight to LSTM/Transformer forecasting | Aligns with the "explainability before black boxes" principle, produces a benchmark that any ML model must beat in backtests, and delivers user value months earlier. ML augments, then gradually outweighs, the rules. |
| AD-08 | **Monorepo** (`apps/web`, `apps/api`, `ml/`, `infra/`, `docs/`) | Polyrepo | Atomic cross-stack changes, one CI setup, shared OpenAPI-generated client types. |
| AD-09 | **Docker Compose (dev) → single cloud env on AWS ECS (prod) → K8s only if needed** | K8s from day 1; Azure | Kubernetes before product-market fit is pure overhead. ECS + RDS + ElastiCache gives managed Postgres/Redis with a fraction of the ops load. AWS chosen over Azure for broader managed-service maturity; nothing in the design is AWS-specific, so switching stays feasible. |
| AD-10 | **LLM (Claude API) for natural-language explanations and the chat assistant**, strictly grounded on computed analytics | Template-only text; fine-tuned local LLM | Templates ship in v1 (deterministic, cheap). The LLM layer then rewrites grounded facts (indicator values, model outputs, risk metrics) into fluent rationale — it is never allowed to invent numbers or recommendations. Guardrails: the signal itself always comes from the engine, never from the LLM. |

---

## 4. Target System Architecture

```mermaid
flowchart LR
    SPA[React SPA - Vite, TS, Tailwind]
    NGX[Nginx reverse proxy]
    subgraph API[FastAPI modular monolith]
        AUTH[Auth and Users]
        MKT[Market Data]
        ANA[Technical and Quant Analysis]
        REC[Recommendation Engine]
        PORT[Portfolio]
        ALR[Alerts]
        CHAT[AI Chat]
        WSG[WebSocket gateway]
    end
    subgraph WK[Celery workers - horizontally scalable]
        ING[Data ingestion]
        IND[Indicator and quant jobs]
        MLW[ML training and inference]
        SEN[Sentiment pipeline]
        ALW[Alert evaluator]
    end
    PG[(PostgreSQL + TimescaleDB)]
    RD[(Redis - cache, streams, queues)]
    OBJ[(Object storage - models, artifacts)]
    EXT[External providers: XTB xAPI, Twelve Data, FMP, Finnhub, FRED, News, Reddit, SEC]

    SPA --> NGX --> API
    SPA <--> WSG
    API <--> PG
    API <--> RD
    WK <--> PG
    WK <--> RD
    MLW <--> OBJ
    ING <--> EXT
    RD --> WSG
```

Principles applied: Clean Architecture inside each module (domain → application → infrastructure), DDD bounded contexts matching the modules above, event-driven communication between modules via Redis Streams (so extraction into services later is mechanical), CQRS-lite where it pays off (denormalized read models for the dashboard and screener, fed by worker events).

### Non-functional targets (v1)

- API p95 latency < 250 ms for read endpoints; quote-to-screen latency < 1 s.
- Availability 99.5% (single-region, managed services).
- Designed for ~10k registered users / ~500 concurrent WebSocket clients before any re-architecture.
- Full audit trail of every recommendation shown to a user (inputs, model version, output) — needed for both trust and compliance.

---

## 5. Data Strategy

### 5.1 Provider tiering

| Tier | Provider | Role | Cost notes (verify at signup) |
|------|----------|------|------------------------------|
| 1 | **XTB xAPI** | Source of truth for the instrument universe, tradability, real-time quotes | Free with an XTB account |
| 2 | **Twelve Data** | Primary OHLCV history (covers EU + US listings, matching XTB's universe) | Free 800 req/day; paid from ~$29/mo |
| 2 | **Financial Modeling Prep** | Fundamentals, statements, ratios, dividends | Free 250 req/day; paid from ~$25/mo |
| 2 | **Finnhub** | News, earnings calendar, analyst estimates, basic sentiment | Free 60 req/min (limited scope); paid tiers |
| 3 | **Polygon.io** | High-quality US market data if/when latency matters | US-focused — weak for XTB's EU listings |
| 3 | **Alpha Vantage** | Backup/fill-in only | Free tier now ~25 req/day — demo-grade |
| 3 | **FRED** | Macro indicators (rates, CPI, unemployment) | Free |
| 3 | **SEC EDGAR** | Filings, insider transactions (US names) | Free |
| 4 | **NewsAPI** | Broad news aggregation | Free tier is non-commercial + delayed; business tier expensive (~$449/mo) — prefer Finnhub/Marketaux first |
| 4 | **Reddit API** | Social sentiment | Free within rate limits |
| 4 | **X/Twitter API** | Social sentiment | **Deferred** — paid tiers start ~$200/mo with tight caps; poor cost/value for v1 |
| — | Yahoo Finance | Ad-hoc verification only | Unofficial/fragile — never a production dependency |

**Design rule:** every provider sits behind an adapter (anti-corruption layer) with a common interface, per-provider rate limiter, and a failover chain (e.g., candles: Twelve Data → Alpha Vantage → cached). Swapping providers must never touch domain code.

### 5.2 XTB xAPI — specifics and risks to validate in a Phase-0 spike

- JSON-over-WebSocket protocol (xStation5 API), separate demo and real endpoints; login uses account credentials.
- Provides: full symbol catalog (`getAllSymbols` — the authoritative XTB universe), tick prices, candle history, streaming quotes.
- Does **not** provide fundamentals or news — hence Tier 2 providers.
- Known constraints to confirm: command rate limiting (~200 ms between requests), limited candle history depth per timeframe, connection count limits, and Terms-of-Service scope for this use.
- **Symbol mapping is a real project risk:** XTB tickers (e.g., `AAPL.US`) must be reconciled with each provider's symbology (ISIN where possible). Build a `symbol_mappings` table early.

### 5.3 Data pipeline stages

1. **Ingestion** — Celery beat schedules per data class: streaming quotes (continuous), OHLCV (per timeframe close), fundamentals (daily/weekly), news (15 min), macro (daily), social (hourly).
2. **Validation** — schema + sanity checks (pandera): no negative prices, gap detection, split/dividend adjustment consistency, staleness flags. Bad data is quarantined, never silently dropped.
3. **Storage** — raw → Timescale hypertables (`ohlcv`), relational tables (fundamentals, news), Redis for hot quotes/last values.
4. **Feature layer** — computed indicators and quant features persisted per (instrument, timeframe) so the API, screener, ML training and backtests all read the *same* numbers.
5. **Serving** — REST + WebSocket, Redis-cached, with continuous aggregates for heavy dashboard queries.

---

## 6. Database Schema (v1 outline)

Full DDL is a Phase-0/1 deliverable (`docs/database-schema.md`). Entity groups:

- **Identity & access:** `users`, `user_profiles` (risk profile, experience, horizon preferences), `roles`, `user_roles`, `sessions/refresh_tokens`, `audit_logs`.
- **Market data:** `exchanges`, `instruments` (XTB universe, type stock/ETF, sector, geography), `symbol_mappings` (per provider), `ohlcv` (hypertable), `quotes_latest`, `corporate_actions`, `dividends`.
- **Fundamentals & macro:** `fundamentals_snapshots`, `financial_ratios`, `macro_series`, `economic_events`, `earnings_calendar`.
- **Analytics:** `indicator_values` (hypertable), `quant_metrics`, `support_resistance_levels`, `market_regimes`.
- **News & sentiment:** `news_articles`, `social_posts`, `sentiment_scores` (per instrument, per source, aggregated −100..+100), `insider_transactions`.
- **Recommendations:** `recommendations` (signal, confidence, risk, entry/exit/SL/TP, ROI, R:R, horizon, model_version), `recommendation_inputs` (the exact features used — the explainability/audit backbone), `recommendation_explanations`.
- **Portfolio:** `portfolios`, `positions`, `transactions`, `portfolio_snapshots` (daily P/L, value), `rebalance_suggestions`.
- **Engagement:** `watchlists`, `watchlist_items`, `alerts`, `alert_triggers`, `notifications`, `chat_conversations`, `chat_messages`.
- **ML ops:** `model_registry`, `training_runs`, `backtests`, `backtest_results`, `prediction_logs` (for drift monitoring).

---

## 7. API Design (outline)

REST under `/api/v1`, OpenAPI-generated TypeScript client, cursor pagination, RFC 7807 error format.

- `/auth` — register, login, refresh, MFA, OAuth callbacks.
- `/users/me` — profile, risk questionnaire, preferences.
- `/instruments` — catalog, search, detail, fundamentals.
- `/market` — quotes, candles (`?timeframe=`), movers, sectors, screener (POST with filter DSL).
- `/analysis/{symbol}` — technical indicators, quant metrics, support/resistance, regime.
- `/recommendations` — list (filter by signal/horizon/profile), detail with full explanation, history + outcome tracking.
- `/portfolios` — CRUD, positions, transactions, import (CSV), analytics (P/L, CAGR, allocation, correlation, risk), rebalance suggestions.
- `/watchlists`, `/alerts`, `/notifications` — CRUD + trigger history.
- `/news`, `/sentiment/{symbol}`, `/calendar` — feeds.
- `/chat` — conversations with the grounded AI assistant (SSE streaming).
- **WebSocket** `/ws`: multiplexed channels — `quotes:{symbol}`, `portfolio:{id}`, `alerts`, `recommendations`.

---

## 8. AI / ML Plan

### 8.1 Phase A — Deterministic signal engine (ships in Phase 1)

Weighted scoring across indicator families (trend: EMA/SMA crosses, ADX, Ichimoku; momentum: RSI, MACD, OBV; volatility: Bollinger, ATR; volume: VWAP, volume profile; levels: Fibonacci, S/R, trendlines). Score → 6-level signal per horizon; confidence = agreement ratio between families; every rule contributes a human-readable clause to the explanation. This is the **benchmark all ML must beat**.

### 8.2 Phase B — Classic ML (Phase 3)

- **Features:** indicator values, returns/vol at multiple lags, cross-sectional ranks, regime flags, fundamental ratios, sentiment aggregates.
- **Labeling:** triple-barrier method (profit-take / stop / time-expiry) per horizon — avoids the naive "up tomorrow?" label.
- **Models:** XGBoost classifiers (direction + barrier-hit probability) per horizon bucket.
- **Validation:** walk-forward (purged, embargoed splits — no look-ahead), evaluated on *financial* metrics via vectorbt (hit rate, profit factor, Sharpe of a signal-following portfolio), not just AUC.
- **Explainability:** SHAP values mapped to plain-language factor statements.

### 8.3 Phase C — Deep learning & advanced quant (Phase 3–4)

LSTM / Temporal Fusion Transformer for price-path and volatility forecasting; HMM or clustering for market-regime detection; Monte Carlo simulation for portfolio outcome distributions; Prophet only as a seasonality baseline (it is in maintenance mode). Reinforcement learning stays a research track (explicitly not for execution).

### 8.4 Sentiment pipeline (Phase 4)

FinBERT (or an LLM scorer) over news headlines/bodies, Reddit posts, earnings-call summaries and insider-transaction signals → per-source scores → decay-weighted aggregation into `sentiment_score ∈ [−100, +100]` per instrument, with source breakdown stored for explainability.

### 8.5 Recommendation fusion

`final_score = w_t·technical + w_m·ML_probability + w_s·sentiment + w_q·quant_risk_adjustments`, with weights per horizon and **thresholds shifted by user profile** (a Conservative profile needs a stronger score to see `Buy`, and gets tighter stop-losses). Levels: entry from current price vs. S/R; stop-loss = k·ATR (k by profile); take-profit from R:R target and resistance; expected ROI and risk/reward computed from those levels. Output persisted with every input for audit.

### 8.6 Model governance

MLflow for experiment tracking + model registry; scheduled retraining; drift monitoring on `prediction_logs`; a model is promoted only if it beats the current champion **and** the rule-based benchmark in out-of-sample backtests; confidence calibration (reliability curves) so "80% confidence" means something.

---

## 9. Frontend Plan

- **Look & feel:** Bloomberg/TradingView-inspired — dark theme default, dense but scannable, keyboard-friendly (command palette for symbol search). Framer Motion only for micro-interactions (no gratuitous animation).
- **Routes:** `/dashboard` (market overview: indices proxies, movers, heatmap, top AI recommendations, news), `/screener` (stocks + ETFs, filter builder), `/instrument/:symbol` (chart + indicators + recommendation card + fundamentals + news + sentiment), `/portfolio` (analytics, allocation, P/L, rebalancing), `/recommendations` (feed + history + outcomes), `/alerts`, `/chat`, `/settings` (profile, risk questionnaire, notifications).
- **Data layer:** React Query for all server state (SSE/WS-invalidated), Zustand for UI state, generated API client from OpenAPI, WebSocket hook with reconnect/backoff.
- **Charting:** Lightweight Charts wrapper component (candles, overlays, S/R lines, signal markers); Recharts for portfolio/analytics visuals; heatmap via a small custom SVG/canvas component.
- **Quality:** Storybook for the component library; strict TypeScript; ESLint + Prettier.

A wireframe pack (dashboard, instrument page, screener, portfolio, onboarding) is a Phase-0 deliverable in `docs/wireframes/` before heavy UI build-out.

---

## 10. Security Plan

- **AuthN:** JWT access (15 min) + rotating refresh tokens; OAuth 2.0 social login (Google/Apple); TOTP MFA (mandatory for Professional-tier accounts, optional otherwise).
- **AuthZ:** RBAC — `user`, `premium`, `admin`, `system`; enforced in a FastAPI dependency layer, never in the frontend alone.
- **Transport & storage:** TLS everywhere; encryption at rest (RDS/EBS); field-level encryption for anything sensitive; **no brokerage credentials stored in v1** (XTB API credentials, if a user-linked mode ever ships, would use a vault + explicit consent — out of MVP scope; the platform's own XTB data connection uses a dedicated service account).
- **Secrets:** AWS Secrets Manager / SSM (dev: `.env` + doppler-style tooling); nothing in the repo.
- **API protection:** Redis-backed rate limiting per user/IP, request size limits, strict CORS, security headers via Nginx.
- **Audit:** append-only `audit_logs` for auth events, profile changes, and every recommendation served.
- **Process:** dependency scanning (Dependabot), SAST in CI, secret scanning, pen test before public launch; GDPR basics (data export/delete) since XTB's audience is heavily EU.

---

## 11. Compliance & Legal (do not skip)

Personalized investment recommendations can constitute **regulated investment advice** (MiFID II in the EU; SEC/FINRA rules for US users). This shapes product wording and features:

- Position the product as **decision-support / research and education**, with explicit, persistent disclaimers ("not investment advice"; past performance ≠ future results).
- Log every recommendation with its inputs (already in the schema) — the audit trail doubles as a compliance artifact.
- Review data-provider licenses for **display vs. derived-data rights** and the XTB API ToS for third-party app usage.
- Get a legal review before any public/commercial launch; scope (personal tool vs. public SaaS) changes the obligations dramatically — this is Open Question #3.

---

## 12. Testing Strategy

- **Unit:** pytest (backend, ≥80% on domain logic), Vitest (frontend). **Financial-math golden tests:** indicator and quant metrics validated against known-good reference values — a wrong Sharpe ratio is worse than a crash.
- **Integration:** API tests against ephemeral Postgres/Redis (testcontainers); provider adapters tested against recorded fixtures (VCR-style), never live APIs in CI.
- **E2E:** Playwright on the critical journeys (onboard → screen → analyze → recommend → track).
- **ML:** deterministic pipeline tests, leakage checks (no future data in features), backtest reproducibility (pinned seeds/data snapshots), champion/challenger gates.
- **Non-functional:** load tests on WS fan-out and screener queries (k6); chaos-lite: provider-outage simulations must degrade gracefully to cached data with staleness banners.

---

## 13. CI/CD & Environments

- **GitHub Actions:** lint + typecheck + unit → integration → build images → E2E on preview env → deploy staging (auto) → deploy prod (manual approval). Separate scheduled workflow for ML retraining.
- **Environments:** local (Docker Compose: pg+timescale, redis, api, workers, web), staging, prod. IaC with Terraform from Phase 0 so environments never drift.
- **Observability:** structured JSON logs, Prometheus + Grafana (API latency, queue depth, ingestion lag, provider error rates, prediction drift), Sentry for both apps, uptime alerts.

---

## 14. Delivery Roadmap

**Assumptions:** 2–4 developers (one ML-leaning), 2-week sprints. A solo build stretches this ~2×. Phases have exit criteria — do not start ML (Phase 3) until Phase 1's data quality gates pass.

### Phase 0 — Foundations (Sprints 1–2)
- Monorepo, CI skeleton, Docker Compose, Terraform baseline.
- FastAPI + React shells, auth (register/login/JWT), dark-theme design tokens.
- **Spikes:** XTB xAPI (login, symbol catalog, candles, streaming — validate §5.2 risks), Twelve Data + FMP coverage vs. XTB universe, symbol mapping strategy.
- DB schema v1 + migrations (Alembic). Wireframe pack.
- **Exit:** XTB instrument universe ingested; a live streamed quote visible in the dev UI; ADRs updated with spike findings.

### Phase 1 — Market Data & Technical Analysis (Sprints 3–5)
- OHLCV ingestion + hypertables; candle API; instrument page with Lightweight Charts.
- Indicator engine (RSI, MACD, EMA/SMA, VWAP, ATR, Bollinger, Ichimoku, ADX, OBV, Fibonacci, S/R detection) + chart overlays.
- Screener v1, top gainers/losers, watchlists, real-time quotes over WS.
- **Rule-based signal engine v1** with template explanations (§8.1).
- **Exit:** any XTB stock/ETF searchable with chart, indicators and an explainable signal; data-quality dashboard green.

### Phase 2 — Portfolio & Risk (Sprints 6–8) → **MVP**
- Portfolios, positions, transactions, CSV import; daily snapshot jobs (P/L, Total Return, CAGR).
- Quant engine: volatility, beta, Sharpe, Sortino, max drawdown, correlation matrix, risk score, diversification score.
- Allocation views (sector/geo), dividend tracking, rebalancing suggestions v1.
- Risk-profile onboarding questionnaire; alerts engine + notification center (email/web push).
- **Exit:** a user manages a real portfolio with professional analytics and profile-aware rule-based signals.

### Phase 3 — ML Recommendations (Sprints 9–12)
- Backtesting infrastructure (vectorbt) + leakage-safe feature store.
- Triple-barrier labeling, XGBoost models, walk-forward validation, MLflow.
- Recommendation engine v2: fusion scoring, entry/exit/SL/TP levels, ROI & R:R, per-profile thresholds, SHAP → LLM natural-language explanations.
- Drift monitoring, scheduled retraining, confidence calibration; v2 vs. v1 champion gate.
- **Exit:** AI recommendations with calibrated confidence, levels and grounded explanations, demonstrably ≥ the rule benchmark out-of-sample.

### Phase 4 — Sentiment, News & Assistant (Sprints 13–15)
- News ingestion + FinBERT scoring → `sentiment_score` live per instrument; news feed UI.
- Reddit ingestion; sentiment joins the fusion weights; economic + earnings calendars; SEC insider data; analyst estimates.
- **AI chat assistant**: LLM with tool access to platform analytics (quotes, indicators, recommendations, portfolio) — answers grounded, refuses to fabricate.
- **Exit:** sentiment influences recommendations with visible source breakdown; assistant answers portfolio/market questions correctly.

### Phase 5 — Hardening & Launch (Sprints 16–18)
- MFA, OAuth providers, full RBAC, rate limiting, audit-log UI.
- Pen test + fixes, load testing, cost optimization, K8s go/no-go decision.
- Legal/compliance review (§11), disclaimers UX, beta program → production launch.
- Complete the blueprint doc set (§16).

---

## 15. Top Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| XTB xAPI limits/ToS tighter than assumed | Universe/quotes pipeline blocked | Phase-0 spike first; adapter design allows substituting quote providers; cache aggressively |
| Symbol mapping errors across providers | Wrong data → wrong recommendations | ISIN-based `symbol_mappings`, automated cross-provider price reconciliation checks |
| Data provider costs balloon | Budget | Tiered providers, per-provider budgets/rate limiters, batch over streaming where possible |
| ML models underperform | Product credibility | Rule-based engine is always the floor; champion/challenger gates; never ship an uncalibrated model |
| Regulatory exposure (investment advice) | Legal | §11: positioning, disclaimers, audit trail, legal review before launch |
| TradingView license delay | UI schedule | Lightweight Charts (OSS) from day 1; full library is an upgrade, not a dependency |
| TA-Lib build friction on Windows | Dev velocity | Docker-first dev; pandas-ta fallback |
| Look-ahead/survivorship bias in backtests | Silently wrong signals | Purged walk-forward CV, point-in-time data discipline, leakage tests in CI |
| Scope creep (the spec is huge) | Never shipping | Phase gates + MVP definition; everything past Phase 2 is negotiable, the MVP is not |

---

## 16. Repository Structure (proposed)

```
D:\Financiero\
├── apps/
│   ├── web/            # React + Vite + TS + Tailwind
│   └── api/            # FastAPI modular monolith (DDD modules)
│       └── src/
│           ├── modules/{auth,market,analysis,recommendations,portfolio,alerts,chat}/
│           │   └── {domain,application,infrastructure,api}/
│           └── core/   # config, db, events, security
├── workers/            # Celery apps (ingestion, analytics, ml, sentiment, alerts)
├── ml/                 # research notebooks, pipelines, backtests, model code
├── packages/shared/    # OpenAPI-generated client, shared types
├── infra/              # docker/, terraform/, k8s/ (later)
├── docs/               # blueprint deliverables (below)
└── PLAN.md             # this file
```

### Blueprint deliverables map (from CONTEXT.md → `docs/`)

| Deliverable | File | Produced in |
|---|---|---|
| Executive Summary / Func. & Non-func. Requirements | `docs/requirements.md` | Phase 0 |
| System / Backend / Frontend / AI Architecture | `docs/architecture.md` | Phase 0, evolves |
| Database Schema | `docs/database-schema.md` | Phase 0–1 |
| API Design | `docs/api-design.md` + OpenAPI | Phase 1 |
| ML Pipeline / Data Pipeline | `docs/ml-pipeline.md`, `docs/data-pipeline.md` | Phase 3 |
| Wireframes / Dashboard Layouts / User Journey | `docs/wireframes/`, `docs/user-journey.md` | Phase 0–1 |
| Roadmap / Sprint Planning | this file + `docs/sprints/` | living |
| CI/CD / Testing / Deployment Strategy | `docs/devops.md`, `docs/testing.md` | Phase 0, evolves |
| Future Improvements | `docs/future.md` | living |

---

## 17. Open Questions (answers change the plan)

1. **XTB API access** — do you have an XTB account (demo or real) to run the Phase-0 spike against?
2. **Monthly data budget** — determines Tier-2 provider plans (~$0 free-tier-only vs. ~$100–200/mo comfortable).
3. **Personal tool or public SaaS?** — changes compliance burden (§11), auth scope, and infrastructure sizing.
4. **UI language** — Spanish, English, or both (i18n from day 1 is cheap; retrofitting is not)?
5. **Team size / timeline expectations** — the roadmap assumes 2–4 devs; solo doubles it.

## 18. Future Improvements (post-launch backlog)

Paper-trading simulator (fits the no-execution principle), portfolio optimization (Black-Litterman / HRP), options-aware hedging analytics (currently out of scope), mobile app, multi-broker universes, social/community features, full TradingView Charting Library upgrade, RL research track, alternative data (satellite/credit-card panels) — each requires its own cost/benefit review.

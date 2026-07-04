# Advisor Web

React + Vite + TypeScript + Tailwind v4 SPA — the Bloomberg/TradingView-inspired
dark-theme frontend for the Smart Investment Advisor.

## Stack

- **React 19** + **React Router 7** — routing and views
- **@tanstack/react-query** — server state (quotes, candles, recommendations)
- **Zustand** — client state (auth session, UI)
- **Tailwind CSS v4** — design tokens in `src/index.css` (`@theme`)
- **Vitest** — unit tests

## Layout

```
src/
  components/   layout (AppShell, Sidebar), ui (Panel, SignalBadge), ProtectedRoute
  lib/          api client (axios + JWT refresh), queryClient, format helpers
  pages/        Login, Dashboard, Placeholder (per-phase stubs)
  store/        Zustand auth store (persisted)
```

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production bundle
npm run test       # vitest
npm run lint
```

Configure the API endpoint via `VITE_API_BASE_URL` (defaults to
`http://localhost:8000/api/v1`). See the root [`PLAN.md`](../../PLAN.md).

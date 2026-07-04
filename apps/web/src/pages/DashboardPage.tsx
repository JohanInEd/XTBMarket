import { Panel } from '@/components/ui/Panel'
import { SignalBadge, type Signal } from '@/components/ui/SignalBadge'
import { changeDirection, formatCurrency, formatPercent } from '@/lib/format'

// NOTE: static sample data. Live market data arrives in Phase 1 (PLAN.md §14),
// wired through React Query + the market-data module. Marked clearly in the UI.
const MOVERS = [
  { symbol: 'AAPL.US', name: 'Apple Inc.', price: 228.14, changePct: 1.82 },
  { symbol: 'MSFT.US', name: 'Microsoft', price: 442.57, changePct: 0.94 },
  { symbol: 'NVDA.US', name: 'NVIDIA', price: 121.39, changePct: -2.31 },
  { symbol: 'CSPX.UK', name: 'iShares Core S&P 500', price: 578.2, changePct: 0.41 },
  { symbol: 'VWCE.DE', name: 'Vanguard FTSE All-World', price: 128.66, changePct: -0.18 },
]

const SIGNALS: { symbol: string; signal: Signal; confidence: number; horizon: string }[] = [
  { symbol: 'AAPL.US', signal: 'buy', confidence: 72, horizon: 'Medium' },
  { symbol: 'CSPX.UK', signal: 'strong_buy', confidence: 81, horizon: 'Long' },
  { symbol: 'NVDA.US', signal: 'hold', confidence: 55, horizon: 'Short' },
  { symbol: 'TSLA.US', signal: 'wait', confidence: 48, horizon: 'Short' },
  { symbol: 'INTC.US', signal: 'sell', confidence: 64, horizon: 'Medium' },
]

function ChangeCell({ value }: { value: number }) {
  const dir = changeDirection(value)
  const color =
    dir === 'up' ? 'text-buy' : dir === 'down' ? 'text-sell' : 'text-muted'
  return <span className={`tabular ${color}`}>{formatPercent(value)}</span>
}

export function DashboardPage() {
  return (
    <div className="space-y-4">
      <div className="rounded-md border border-wait/30 bg-wait/10 px-4 py-2 text-xs text-wait">
        <strong>Decision support only.</strong> The figures below are sample data
        for the Phase 0 shell — no live market feed is connected yet. Nothing here
        is investment advice.
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title="Market Movers"
          className="lg:col-span-2"
          actions={<span className="text-[10px] text-muted">Sample data</span>}
        >
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="pb-2 font-medium">Symbol</th>
                <th className="pb-2 font-medium">Name</th>
                <th className="pb-2 text-right font-medium">Price</th>
                <th className="pb-2 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {MOVERS.map((m) => (
                <tr key={m.symbol} className="border-t border-border">
                  <td className="py-2 font-medium">{m.symbol}</td>
                  <td className="py-2 text-muted">{m.name}</td>
                  <td className="py-2 text-right tabular">
                    {formatCurrency(m.price)}
                  </td>
                  <td className="py-2 text-right">
                    <ChangeCell value={m.changePct} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel
          title="Top AI Signals"
          actions={<span className="text-[10px] text-muted">Sample data</span>}
        >
          <ul className="space-y-2">
            {SIGNALS.map((s) => (
              <li
                key={s.symbol}
                className="flex items-center justify-between rounded-md bg-surface-2 px-3 py-2"
              >
                <div>
                  <div className="text-sm font-medium">{s.symbol}</div>
                  <div className="text-[10px] text-muted">
                    {s.horizon} term · {s.confidence}% confidence
                  </div>
                </div>
                <SignalBadge signal={s.signal} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Stat label="Watchlist" value="0" hint="Add symbols in Phase 1" />
        <Stat label="Open Portfolios" value="0" hint="Portfolio arrives in Phase 2" />
        <Stat label="Active Alerts" value="0" hint="Alerts arrive in Phase 2" />
      </div>
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Panel>
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular">{value}</div>
      <div className="mt-1 text-[10px] text-muted">{hint}</div>
    </Panel>
  )
}

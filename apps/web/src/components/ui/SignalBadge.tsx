/** The six recommendation signals (PLAN.md §2) and their color mapping. */
export type Signal =
  | 'strong_buy'
  | 'buy'
  | 'hold'
  | 'wait'
  | 'sell'
  | 'strong_sell'

const CONFIG: Record<Signal, { label: string; className: string }> = {
  strong_buy: { label: 'Strong Buy', className: 'bg-buy-strong/15 text-buy-strong' },
  buy: { label: 'Buy', className: 'bg-buy/15 text-buy' },
  hold: { label: 'Hold', className: 'bg-hold/15 text-hold' },
  wait: { label: 'Wait', className: 'bg-wait/15 text-wait' },
  sell: { label: 'Sell', className: 'bg-sell/15 text-sell' },
  strong_sell: { label: 'Strong Sell', className: 'bg-sell-strong/20 text-sell' },
}

export function SignalBadge({ signal }: { signal: Signal }) {
  const { label, className } = CONFIG[signal]
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  )
}

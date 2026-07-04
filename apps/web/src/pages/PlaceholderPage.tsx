import { Panel } from '@/components/ui/Panel'

const PHASE_LABEL: Record<number, string> = {
  0: 'Foundations (current)',
  1: 'Phase 1 — Market Data & Technical Analysis',
  2: 'Phase 2 — Portfolio & Risk',
  3: 'Phase 3 — ML Recommendations',
  4: 'Phase 4 — Sentiment, News & Assistant',
}

export function PlaceholderPage({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Panel title={title}>
        <p className="text-sm text-muted">
          This section is planned for{' '}
          <span className="text-text">{PHASE_LABEL[phase] ?? `Phase ${phase}`}</span>.
        </p>
        <p className="mt-2 text-xs text-muted">
          The Phase 0 shell wires up authentication, routing, state and theming so
          each feature module can be built against a working foundation. See{' '}
          <span className="tabular">PLAN.md §14</span> for the roadmap.
        </p>
      </Panel>
    </div>
  )
}

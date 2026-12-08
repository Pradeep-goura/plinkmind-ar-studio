import { Notice } from '../components/ui/Notice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { features } from '../features/marketing/content'

const badgeMap = {
  built: { tone: 'published' as const, label: 'Built' },
  testing: { tone: 'info' as const, label: 'In testing' },
  planned: { tone: 'planned' as const, label: 'Planned' },
}

export function FeaturesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Features</h1>
        <p className="mt-2 max-w-2xl">
          Current capabilities and roadmap for Plinkmind AR Studio. Features marked "In testing" are
          implemented and awaiting broader real-phone checks before being called fully supported.
        </p>
      </div>

      <Notice tone="warning" title="Device support varies by phone and browser">
        AR works differently across iOS Safari and Android Chrome. Real-device test records are kept in
        the project's device matrix.
      </Notice>

      <ul className="grid gap-4 sm:grid-cols-2">
        {features.map((feature) => {
          const badge = badgeMap[feature.status]
          return (
            <li key={feature.title} className="rounded-card bg-brand-paper p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{feature.title}</h2>
                <StatusBadge tone={badge.tone} label={badge.label} />
              </div>
              <p className="mt-2 text-sm">{feature.text}</p>
              {feature.note && <p className="mt-2 text-sm text-neutral-700">{feature.note}</p>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

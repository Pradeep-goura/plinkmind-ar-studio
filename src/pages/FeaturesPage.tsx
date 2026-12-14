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
    <div className="space-y-8">
      <div>
        <p className="text-eyebrow">Capability matrix</p>
        <h1 className="text-display-2 mt-2 text-white">
          Platform <span className="font-accent text-gradient">Features</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#b2b0b7]">
          Every studio tool, interaction primitive, and AR runtime built into Plinkmind AR Studio.
          Items marked &ldquo;In testing&rdquo; are implemented and awaiting broader real-phone checks
          before being marked fully supported.
        </p>
      </div>

      <Notice tone="warning" title="Device support varies by phone and browser">
        AR works differently across iOS Safari and Android Chrome. Real-device test records are kept
        in the project&apos;s device matrix.
      </Notice>

      <ul className="grid gap-4 sm:grid-cols-2">
        {features.map((feature) => {
          const badge = badgeMap[feature.status]
          return (
            <li key={feature.title} className="border-flash hover-glow rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-medium text-white">{feature.title}</h2>
                <StatusBadge tone={badge.tone} label={badge.label} />
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-[#b2b0b7]">{feature.text}</p>
              {feature.note && (
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.08em] text-[#dd8bf6]">
                  {feature.note}
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

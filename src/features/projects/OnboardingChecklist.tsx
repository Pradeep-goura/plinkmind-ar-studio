import { Link } from 'react-router-dom'
import type { OnboardingStep } from './onboardingSteps'

export function OnboardingChecklist({ steps }: { steps: OnboardingStep[] }) {
  const doneCount = steps.filter((step) => step.done).length
  if (doneCount === steps.length) return null

  return (
    <section aria-labelledby="start-heading" className="border-flash rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="start-heading" className="text-base font-medium text-white">Getting started</h2>
        <p className="font-mono text-xs text-[#dd8bf6]">{doneCount} of {steps.length} done</p>
      </div>
      <progress value={doneCount} max={steps.length} aria-label="Getting started progress" className="mt-3 w-full accent-[#dd8bf6]" />
      <ol className="mt-3 space-y-2">
        {steps.map((step) => (
          <li key={step.id} className="flex items-center gap-2 text-sm">
            <span aria-hidden="true" className={step.done ? 'text-emerald-300' : 'text-[#dd8bf6]'}>
              {step.done ? '✓' : '○'}
            </span>
            <span className={step.done ? 'text-[#6f6d78] line-through' : 'font-medium text-[#f5f4f7]'}>
              {step.to && !step.done ? (
                <Link to={step.to} className="text-[#dd8bf6] underline">{step.label}</Link>
              ) : (
                step.label
              )}
            </span>
            <span className="sr-only">{step.done ? '(done)' : '(not done yet)'}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

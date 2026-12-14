const tones = {
  planned: 'border border-amber-400/35 bg-amber-500/15 text-amber-200',
  sample: 'border border-[#dd8bf6]/40 bg-[#915cff]/20 text-[#f3d4ff]',
  draft: 'border border-white/15 bg-white/[0.06] text-[#b2b0b7]',
  published: 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  info: 'border border-sky-400/35 bg-sky-500/15 text-sky-200',
}

type StatusBadgeProps = {
  label: string
  tone: keyof typeof tones
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-0.5 font-mono text-[11px] uppercase tracking-[0.08em] ${tones[tone]}`}
    >
      {label}
    </span>
  )
}

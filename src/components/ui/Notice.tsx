import type { ReactNode } from 'react'

const tones = {
  info: 'border-sky-400/35 bg-sky-950/40 text-sky-100',
  warning: 'border-amber-400/40 bg-amber-950/35 text-amber-100',
  error: 'border-[#ff6367]/45 bg-[#361015]/70 text-[#ffd2d3]',
  success: 'border-emerald-400/40 bg-emerald-950/35 text-emerald-100',
}

type NoticeProps = {
  tone?: keyof typeof tones
  title?: string
  children: ReactNode
}

export function Notice({ tone = 'info', title, children }: NoticeProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border border-l-4 p-4 text-sm backdrop-blur ${tones[tone]}`}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  )
}

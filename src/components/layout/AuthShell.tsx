import type { ReactNode } from 'react'

type AuthShellProps = {
  eyebrow: string
  title: string
  accent: string
  subtitle: string
  children: ReactNode
}

const trackingPills = ['SLAM Surface', 'QR & Photo AR', 'AR 360°', 'Face Tracking', '3D Configurator']

export function AuthShell({ eyebrow, title, accent, subtitle, children }: AuthShellProps) {
  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-6 py-4 lg:grid-cols-[1.08fr_430px]">
      <aside className="border-flash relative hidden flex-col justify-between overflow-hidden rounded-[2rem] p-9 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#e93eea]/22 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#915cff]/25 blur-3xl"
        />

        <div className="relative flex items-center justify-between gap-2">
          <span className="glass-edge inline-flex items-center gap-2 rounded-full px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#dd8bf6]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#e93eea]" />
            {eyebrow}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#b2b0b7]">
            Plinkmind.tech
          </span>
        </div>

        <div className="relative my-8 flex items-center gap-6">
          <svg
            viewBox="0 0 180 180"
            className="h-40 w-40 shrink-0 drop-shadow-[0_0_32px_rgba(145,92,255,0.45)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="arWire" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#915cff" />
                <stop offset="52%" stopColor="#e93eea" />
                <stop offset="100%" stopColor="#ffa539" />
              </linearGradient>
            </defs>
            <path d="M18 42V22h20M142 22h20v20M18 138v20h20M142 158h20v-20" fill="none" stroke="url(#arWire)" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="90" cy="126" rx="52" ry="14" fill="none" stroke="#915cff" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 4" />
            <polygon points="90,34 134,58 134,106 90,130 46,106 46,58" fill="#915cff" fillOpacity="0.1" stroke="url(#arWire)" strokeWidth="2" />
            <path d="M90 34v96M46 58l44 24 44-24" fill="none" stroke="url(#arWire)" strokeOpacity="0.7" strokeWidth="1.5" />
            <circle cx="90" cy="82" r="6" fill="#ffa539" />
          </svg>

          <div>
            <h2 className="text-display-2 text-white">
              {title} <span className="font-accent text-gradient">{accent}</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#b2b0b7]">{subtitle}</p>
          </div>
        </div>

        <div className="relative flex flex-wrap gap-2">
          {trackingPills.map((pill) => (
            <span
              key={pill}
              className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#b2b0b7]"
            >
              {pill}
            </span>
          ))}
        </div>
      </aside>

      <div className="border-flash flex flex-col justify-center rounded-[2rem] p-7 shadow-[0_24px_80px_-24px_rgba(145,92,255,0.35)] md:p-9">
        {children}
      </div>
    </div>
  )
}

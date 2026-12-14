import { StatusBadge } from '../../components/ui/StatusBadge'
import { DEMO_EXPERIENCE_SLUG } from '../../lib/config'
import { buildExperienceUrl, isValidSlug } from './experienceUrl'
import { QrCode } from './QrCode'

const demoSlug = isValidSlug(DEMO_EXPERIENCE_SLUG) ? DEMO_EXPERIENCE_SLUG : null

// The 3D model itself lives in the page header. This section is only for opening it on a phone.
export function DemoViewer() {
  if (!demoSlug) return null
  const phoneUrl = buildExperienceUrl(window.location.origin, demoSlug)

  return (
    <section
      aria-labelledby="phone-heading"
      className="border-flash flex flex-wrap items-center gap-8 rounded-[1.75rem] p-6 md:p-8"
    >
      <div className="min-w-[240px] flex-1">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 id="phone-heading" className="text-2xl font-medium text-white">
            Try it on your phone
          </h2>
          <StatusBadge tone="sample" label="Sample experience" />
        </div>
        <p className="max-w-xl text-sm leading-relaxed text-[#b2b0b7]">
          Scan the code with your phone camera to open the live experience and place it in your room
          with AR. Tracking behavior can vary by phone model and lighting.
        </p>
        <a
          href={phoneUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#dd8bf6] hover:text-white"
        >
          Open the AR experience -&gt;
        </a>
      </div>
      <div className="rounded-2xl border border-white/15 bg-white p-2 shadow-[0_0_40px_rgba(145,92,255,0.28)]">
        <QrCode text={phoneUrl} filename="plinkmind-sample-qr.png" showDownload={false} />
      </div>
    </section>
  )
}

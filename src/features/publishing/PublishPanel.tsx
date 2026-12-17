import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import type { Project } from '../../types/project'
import { drawQrCardCanvas } from '../ar/qrCard'
import { buildExperienceUrl } from './experienceUrl'
import { getPublicExperience } from './publicApi'
import type { PublishInfo } from './publishApi'
import { QrCode } from './QrCode'

type PublishPanelProps = {
  project: Project
  info: PublishInfo | undefined
  busy: boolean
  onPublish: () => void
  onUnpublish: () => void
}

export function PublishPanel({ project, info, busy, onPublish, onUnpublish }: PublishPanelProps) {
  const [showQr, setShowQr] = useState(false)
  const [showEmbed, setShowEmbed] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied-link' | 'copied-embed' | 'failed'>('idle')

  if (!info || info.status !== 'live') {
    return (
      <div className="mt-4 border-t border-white/10 pt-4">
        <p className="text-xs text-[#b2b0b7]">
          {info
            ? 'Unpublished. Publishing again keeps the same link and creates a new version.'
            : 'Not published yet.'}
        </p>
        <Button className="mt-2.5 px-4 py-1.5 text-xs" disabled={busy} onClick={onPublish}>
          Publish live
        </Button>
      </div>
    )
  }

  const url = buildExperienceUrl(window.location.origin, info.slug)
  const embedSnippet = `<iframe src="${url}?embed=1" title="${project.name.replace(/"/g, '&quot;')}" style="width:100%;height:560px;border:0;border-radius:16px;" allow="camera;geolocation;xr-spatial-tracking;gyroscope;accelerometer" allowfullscreen></iframe>`
  const onLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname)

  function downloadEmbedHtml() {
    if (!info) return
    const safeTitle = project.name.replace(/[<>&"]/g, '')
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeTitle}</title>
  <style>html,body,iframe{margin:0;padding:0;width:100%;height:100%;border:0;background:#060508;}</style>
</head>
<body>
  <iframe src="${url}?embed=1" title="${safeTitle}" allow="camera;geolocation;xr-spatial-tracking;gyroscope;accelerometer" allowfullscreen></iframe>
</body>
</html>`
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `plinkmind-embed-${info.slug}.html`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  async function copyText(text: string, mode: 'copied-link' | 'copied-embed') {
    try {
      await navigator.clipboard.writeText(text)
      setCopyState(mode)
    } catch {
      setCopyState('failed')
    }
  }

  function downloadQrCard() {
    if (!info) return
    const canvas = drawQrCardCanvas(url, info.slug, project.name)
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `plinkmind-ar-card-${info.slug}.png`
    link.click()
  }

  async function downloadJsonSnapshot() {
    if (!info) return
    const res = await getPublicExperience(info.slug)
    if (res.status !== 'ok') return
    const blob = new Blob([JSON.stringify(res.experience, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `plinkmind-experience-${info.slug}.json`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  return (
    <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
      <p className="font-mono text-xs uppercase tracking-[0.1em] text-emerald-300">
        Live · version {info.liveVersion}
      </p>

      <div>
        <label htmlFor={`link-${project.id}`} className="mb-1 block text-xs text-[#b2b0b7]">
          Public experience link
        </label>
        <input
          id={`link-${project.id}`}
          readOnly
          value={url}
          onFocus={(event) => event.target.select()}
          className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1.5 font-mono text-xs text-[#f5f4f7]"
        />
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Button variant="outline" className="px-3 py-1 text-xs" onClick={() => void copyText(url, 'copied-link')}>
            Copy link
          </Button>
          <Button variant="outline" className="px-3 py-1 text-xs" onClick={() => setShowQr(!showQr)}>
            {showQr ? 'Hide QR' : 'QR code'}
          </Button>
          <Button variant="outline" className="px-3 py-1 text-xs" onClick={() => setShowEmbed(!showEmbed)}>
            {showEmbed ? 'Hide embed' : 'Embed code'}
          </Button>
          {project.trackingMode === 'qr' && (
            <Button variant="outline" className="px-3 py-1 text-xs" onClick={downloadQrCard}>
              AR QR Card
            </Button>
          )}
          <Button variant="outline" className="px-3 py-1 text-xs" onClick={() => void downloadJsonSnapshot()}>
            Export JSON
          </Button>
        </div>
        <p role="status" className="mt-1.5 text-xs text-[#dd8bf6]">
          {copyState === 'copied-link' && 'Public link copied.'}
          {copyState === 'copied-embed' && 'Embed iframe HTML copied.'}
          {copyState === 'failed' && 'Could not copy automatically. Select and copy manually.'}
        </p>
      </div>

      {showEmbed && (
        <div className="rounded-xl border border-white/10 bg-[#0d0b12] p-3">
          <p className="mb-1 text-xs text-[#b2b0b7]">Website iframe embed snippet:</p>
          <textarea
            readOnly
            rows={3}
            value={embedSnippet}
            onFocus={(event) => event.target.select()}
            className="w-full rounded border border-white/10 bg-black p-2 font-mono text-[11px] text-[#f5f4f7]"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="px-3 py-1 text-xs"
              onClick={() => void copyText(embedSnippet, 'copied-embed')}
            >
              Copy embed HTML
            </Button>
            <Button variant="outline" className="px-3 py-1 text-xs" onClick={downloadEmbedHtml}>
              Download HTML page
            </Button>
          </div>
        </div>
      )}

      {onLocalhost && (
        <p className="text-xs text-amber-200/80">
          This link uses localhost, so it only works on this computer. Phones need the deployed address.
        </p>
      )}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-block font-mono text-xs uppercase tracking-[0.1em] text-[#dd8bf6] hover:text-white"
      >
        Open public page -&gt;
      </a>

      {showQr && (
        <div>
          <QrCode text={url} filename={`plinkmind-qr-${info.slug}.png`} label={project.name} />
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button variant="outline" className="px-3.5 py-1.5 text-xs" disabled={busy} onClick={onPublish}>
          Publish new version
        </Button>
        <Button variant="outline" className="px-3.5 py-1.5 text-xs" disabled={busy} onClick={onUnpublish}>
          Unpublish
        </Button>
      </div>
    </div>
  )
}

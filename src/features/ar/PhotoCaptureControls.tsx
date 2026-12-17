import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import type { CapturedPhoto } from './capturePhoto'

export function PhotoCaptureControls({ onCapture }: { onCapture: () => Promise<CapturedPhoto | null> }) {
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    return () => {
      if (photo) URL.revokeObjectURL(photo.url)
    }
  }, [photo])

  async function take() {
    setBusy(true)
    try {
      const next = await onCapture()
      if (next) {
        setPhoto((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return next
        })
      }
    } finally {
      setBusy(false)
    }
  }

  function download() {
    if (!photo) return
    const link = document.createElement('a')
    link.href = photo.url
    link.download = photo.filename
    link.click()
  }

  async function share() {
    if (!photo || !navigator.share) return
    const file = new File([photo.blob], photo.filename, { type: 'image/jpeg' })
    await navigator.share({ files: [file], title: 'Plinkmind AR' }).catch(() => undefined)
  }

  return (
    <div className="space-y-3">
      <Button variant="outline" onClick={() => void take()} disabled={busy}>
        {busy ? 'Capturing...' : 'Capture AR Photo'}
      </Button>

      {photo && (
        <div className="border-flash flex flex-wrap items-center gap-4 rounded-2xl p-3">
          <img src={photo.url} alt="Captured AR snapshot" className="h-24 w-24 rounded-xl object-cover" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={download} className="px-3.5 py-1.5 text-xs">
              Save Photo
            </Button>
            {typeof navigator.share === 'function' && (
              <Button variant="outline" onClick={() => void share()} className="px-3.5 py-1.5 text-xs">
                Share
              </Button>
            )}
            <Button variant="outline" onClick={() => setPhoto(null)} className="px-3.5 py-1.5 text-xs">
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

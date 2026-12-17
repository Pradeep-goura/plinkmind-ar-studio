import { useEffect, useMemo, useRef } from 'react'
import { Button } from '../../components/ui/Button'
import { createQrMatrix, drawQr } from './qr'

type QrCodeProps = {
  text: string
  filename: string
  showDownload?: boolean
  label?: string
}

function drawBrandedQrExport(qrCanvas: HTMLCanvasElement, label: string): HTMLCanvasElement {
  const out = document.createElement('canvas')
  const qrSize = Math.max(qrCanvas.width, 280)
  const padX = 48
  const padTop = 76
  const padBottom = 68
  out.width = qrSize + padX * 2
  out.height = qrSize + padTop + padBottom
  const ctx = out.getContext('2d')
  if (!ctx) return qrCanvas

  const bg = ctx.createLinearGradient(0, 0, out.width, out.height)
  bg.addColorStop(0, '#07050c')
  bg.addColorStop(0.55, '#130b24')
  bg.addColorStop(1, '#1e0b22')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, out.width, out.height)

  // Iridescent border frame
  const strokeGrad = ctx.createLinearGradient(0, 0, out.width, out.height)
  strokeGrad.addColorStop(0, '#915cff')
  strokeGrad.addColorStop(0.5, '#e93eea')
  strokeGrad.addColorStop(1, '#ffa539')
  ctx.strokeStyle = strokeGrad
  ctx.lineWidth = 3
  ctx.strokeRect(8, 8, out.width - 16, out.height - 16)

  // AR corner reticle brackets around QR slot
  const qx = padX - 10
  const qy = padTop - 10
  const qw = qrSize + 20
  const br = 20
  ctx.strokeStyle = '#dd8bf6'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(qx, qy + br)
  ctx.lineTo(qx, qy)
  ctx.lineTo(qx + br, qy)
  ctx.moveTo(qx + qw - br, qy)
  ctx.lineTo(qx + qw, qy)
  ctx.lineTo(qx + qw, qy + br)
  ctx.moveTo(qx, qy + qw - br)
  ctx.lineTo(qx, qy + qw)
  ctx.lineTo(qx + br, qy + qw)
  ctx.moveTo(qx + qw - br, qy + qw)
  ctx.lineTo(qx + qw, qy + qw)
  ctx.lineTo(qx + qw, qy + qw - br)
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(padX, padTop, qrSize, qrSize)
  ctx.drawImage(qrCanvas, padX, padTop, qrSize, qrSize)

  ctx.fillStyle = '#dd8bf6'
  ctx.font = '600 14px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('PLINKMIND · SCAN FOR AR', out.width / 2, 42)

  ctx.fillStyle = '#f5f4f7'
  ctx.font = '500 15px system-ui, sans-serif'
  ctx.fillText(label.slice(0, 34), out.width / 2, out.height - 26)
  return out
}

export function QrCode({ text, filename, showDownload = true, label = 'Launch WebAR Experience' }: QrCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const matrix = useMemo(() => createQrMatrix(text), [text])

  useEffect(() => {
    if (canvasRef.current) drawQr(canvasRef.current, matrix)
  }, [matrix])

  function download() {
    if (!canvasRef.current) return
    const branded = drawBrandedQrExport(canvasRef.current, label)
    branded.toBlob((blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = filename
      link.click()
      URL.revokeObjectURL(link.href)
    }, 'image/png')
  }

  return (
    <div className="border-flash relative inline-flex flex-col items-center gap-3 overflow-hidden rounded-2xl p-4 shadow-[0_12px_40px_-14px_rgba(145,92,255,0.45)]">
      <div className="flex w-full items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#dd8bf6]">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#e93eea]" />
          AR Target
        </span>
        <span className="text-[#b2b0b7]">WebAR</span>
      </div>

      <div className="relative p-2">
        <span aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-4 w-4 rounded-tl border-l-2 border-t-2 border-[#915cff]" />
        <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-4 w-4 rounded-tr border-r-2 border-t-2 border-[#dd8bf6]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 rounded-bl border-b-2 border-l-2 border-[#e93eea]" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 rounded-br border-b-2 border-r-2 border-[#ffa539]" />
        <div className="rounded-xl bg-white p-2 shadow-[0_0_24px_rgba(145,92,255,0.3)]">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`QR code for ${text}`}
            className="block h-auto w-[184px] max-w-full rounded"
          />
        </div>
      </div>

      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#b2b0b7]">
        Scan with phone camera
      </p>

      {showDownload && (
        <Button variant="primary" className="w-full px-4 py-2 text-xs font-semibold" onClick={download}>
          Download AR QR (PNG)
        </Button>
      )}
    </div>
  )
}

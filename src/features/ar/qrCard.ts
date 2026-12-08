import encodeQR from 'qr'

const PALETTE = ['#6c5cff', '#ff5fa2', '#22d3ee', '#fbbf24', '#34d399', '#111133', '#ffffff', '#f97316']

function hashString(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }
  return h >>> 0
}

function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Draw a deterministic high-contrast AR QR Card for `url`.
 * Bare QR codes track poorly because their squares repeat; the deterministic
 * geometric border gives MindAR unique corners and edges while staying identical
 * between the creator's print card and the viewer's tracker.
 */
export function drawQrCardCanvas(
  url: string,
  slugSeed: string,
  footer = 'Plinkmind AR Studio',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 1000
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const rnd = seededRandom(hashString(slugSeed))
  const bg = ctx.createLinearGradient(0, 0, 800, 1000)
  bg.addColorStop(0, '#24135f')
  bg.addColorStop(1, '#5b1048')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 800, 1000)

  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = PALETTE[Math.floor(rnd() * PALETTE.length)]!
    ctx.globalAlpha = 0.6 + rnd() * 0.4
    const x = rnd() * 800
    const y = rnd() * 1000
    const s = 8 + rnd() * 46
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rnd() * Math.PI)
    const k = rnd()
    ctx.beginPath()
    if (k < 0.3) ctx.arc(0, 0, s / 2, 0, Math.PI * 2)
    else if (k < 0.6) ctx.rect(-s / 2, -s / 5, s, (s * 2) / 5)
    else {
      ctx.moveTo(0, -s / 2)
      ctx.lineTo(s / 2, s / 2)
      ctx.lineTo(-s / 2, s / 2)
      ctx.closePath()
    }
    ctx.fill()
    ctx.restore()
  }
  ctx.globalAlpha = 1

  const matrix = encodeQR(url, 'raw', { ecc: 'medium', border: 2 })
  const size = 460
  const pad = 28
  const x0 = (800 - size) / 2
  const y0 = 160
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x0 - pad, y0 - pad, size + pad * 2, size + pad * 2)

  const cell = size / matrix.length
  ctx.fillStyle = '#111133'
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r]!
    for (let c = 0; c < row.length; c++) {
      if (row[c]) {
        ctx.fillRect(x0 + c * cell, y0 + r * cell, Math.ceil(cell), Math.ceil(cell))
      }
    }
  }

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 42px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('SCAN FOR AR', 400, 740)
  ctx.font = '600 28px system-ui, sans-serif'
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(footer.slice(0, 40), 400, 800)

  return canvas
}

import type * as THREE from 'three'

export type CapturedPhoto = {
  blob: Blob
  url: string
  filename: string
}

/**
 * Composites camera video (when active) + live Three.js WebGL layer into a crisp JPG photo.
 */
export async function captureArSnapshot(options: {
  stage: HTMLElement
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.Camera
  video?: HTMLVideoElement | null
  title?: string
  showWatermark?: boolean
}): Promise<CapturedPhoto | null> {
  const { stage, renderer, scene, camera, video, title = 'plinkmind-ar', showWatermark = true } = options
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const rect = stage.getBoundingClientRect()
  const w = Math.max(2, Math.round(rect.width * dpr))
  const h = Math.max(2, Math.round(rect.height * dpr))

  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#060508'
  ctx.fillRect(0, 0, w, h)

  if (video && video.videoWidth > 0) {
    const vRect = video.getBoundingClientRect()
    const dx = (vRect.left - rect.left) * dpr
    const dy = (vRect.top - rect.top) * dpr
    ctx.drawImage(video, dx, dy, vRect.width * dpr, vRect.height * dpr)
  }

  // Re-render right before reading domElement so the WebGL drawing buffer contains the live frame.
  renderer.render(scene, camera)
  ctx.drawImage(renderer.domElement, 0, 0, w, h)

  if (showWatermark) {
    const tag = 'Made with Plinkmind AR'
    ctx.font = `600 ${Math.round(13 * dpr)}px system-ui, sans-serif`
    const tw = ctx.measureText(tag).width
    ctx.fillStyle = 'rgba(6, 5, 8, 0.72)'
    ctx.beginPath()
    ctx.roundRect(w - tw - 28 * dpr, h - 38 * dpr, tw + 20 * dpr, 26 * dpr, 13 * dpr)
    ctx.fill()
    ctx.fillStyle = '#dd8bf6'
    ctx.fillText(tag, w - tw - 18 * dpr, h - 20 * dpr)
  }

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, 'image/jpeg', 0.92))
  if (!blob) return null
  const slug = title.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'plinkmind-ar'
  return {
    blob,
    url: URL.createObjectURL(blob),
    filename: `${slug}.jpg`,
  }
}

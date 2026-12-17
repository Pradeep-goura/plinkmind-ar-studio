export type CameraHandle = {
  video: HTMLVideoElement
  stop: () => void
}

export type BoxRect = {
  left: number
  top: number
  width: number
  height: number
}

async function acquireStream(facing: 'environment' | 'user'): Promise<MediaStream> {
  const attempts: MediaStreamConstraints[] = [
    { audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } } },
    { audio: false, video: { facingMode: { ideal: facing } } },
    { audio: false, video: true },
  ]
  let lastError: unknown
  for (const constraints of attempts) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints)
    } catch (error) {
      lastError = error
      const name = error instanceof Error ? error.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'NotFoundError') {
        throw error
      }
    }
  }
  throw lastError
}

export async function openCamera(facing: 'environment' | 'user' = 'environment'): Promise<CameraHandle> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(
      window.isSecureContext
        ? 'This browser cannot open the camera.'
        : 'Camera access requires HTTPS.',
    )
  }

  const video = document.createElement('video')
  video.setAttribute('playsinline', '')
  video.setAttribute('muted', '')
  video.setAttribute('autoplay', '')
  video.muted = true

  const stream = await acquireStream(facing)
  video.srcObject = stream

  await new Promise<void>((resolve) => {
    if (video.readyState >= 1 && video.videoWidth) {
      resolve()
      return
    }
    const timer = window.setTimeout(resolve, 4000)
    const done = () => {
      window.clearTimeout(timer)
      resolve()
    }
    video.addEventListener('loadedmetadata', done, { once: true })
    video.addEventListener('loadeddata', done, { once: true })
  })
  await video.play().catch(() => undefined)
  video.width = video.videoWidth || 640
  video.height = video.videoHeight || 480

  return {
    video,
    stop() {
      stream.getTracks().forEach((track) => track.stop())
      video.remove()
    },
  }
}

export function coverBox(container: HTMLElement, srcW: number, srcH: number): BoxRect {
  const cw = Math.max(container.clientWidth, 1)
  const ch = Math.max(container.clientHeight, 1)
  const srcAspect = srcW / Math.max(srcH, 1)
  let width: number
  let height: number
  if (srcAspect > cw / ch) {
    height = ch
    width = ch * srcAspect
  } else {
    width = cw
    height = cw / srcAspect
  }
  return { left: (cw - width) / 2, top: (ch - height) / 2, width, height }
}

export function placeBox(node: HTMLElement, box: BoxRect): void {
  node.style.position = 'absolute'
  node.style.left = `${box.left}px`
  node.style.top = `${box.top}px`
  node.style.width = `${box.width}px`
  node.style.height = `${box.height}px`
}

export function explainCameraError(error: unknown): string {
  const name = error instanceof Error ? error.name : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera permission was denied. Allow camera access in your browser settings and try again.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera was found on this device.'
  }
  if (name === 'NotReadableError') {
    return 'The camera is already in use by another app or tab.'
  }
  return error instanceof Error ? error.message : 'Could not start the camera.'
}

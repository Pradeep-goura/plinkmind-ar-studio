import '@google/model-viewer'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'

type ArLauncherProps = { src: string; alt: string }

type ModelViewerEl = HTMLElement & {
  canActivateAR?: boolean
  activateAR?: () => Promise<void>
}

// Route <model-viewer>'s Draco decoder to our self-hosted /draco/gltf/ files so CSP never blocks gstatic.com.
const mvCtor = customElements.get('model-viewer') as { dracoDecoderLocation?: string } | undefined
if (mvCtor) mvCtor.dracoDecoderLocation = '/draco/gltf/'

export default function ArLauncher({ src, alt }: ArLauncherProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<ModelViewerEl | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [canAr, setCanAr] = useState(false)
  const [problem, setProblem] = useState('')

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const viewer = document.createElement('model-viewer') as ModelViewerEl
    viewer.setAttribute('src', src)
    viewer.setAttribute('alt', alt)
    viewer.setAttribute('autoplay', '')
    viewer.setAttribute('ar', '')
    viewer.setAttribute('ar-modes', 'scene-viewer quick-look webxr')
    viewer.setAttribute('ar-scale', 'auto')
    viewer.setAttribute('crossorigin', 'anonymous')
    viewer.setAttribute('camera-controls', '')
    viewer.setAttribute('touch-action', 'pan-y')
    viewer.setAttribute('shadow-intensity', '1')
    viewer.style.cssText = 'display:block;width:100%;height:320px;background:#07060b;border-radius:16px;'

    const button = document.createElement('button')
    button.setAttribute('slot', 'ar-button')
    button.type = 'button'
    button.textContent = 'View in AR'
    button.style.cssText =
      'position:absolute;bottom:14px;right:14px;padding:10px 18px;border:1px solid rgba(255,255,255,0.22);border-radius:9999px;' +
      'background:linear-gradient(115deg,#302b89,#8843db,#cf38c9);color:#ffffff;font-size:14px;font-weight:600;cursor:pointer;'
    viewer.appendChild(button)

    const onLoad = () => {
      setLoaded(true)
      setCanAr(Boolean(viewer.canActivateAR))
    }
    const onError = () => {
      setLoaded(true)
      setProblem('The model could not be prepared for AR.')
    }
    const onArStatus = (event: Event) => {
      const status = (event as CustomEvent<{ status?: string }>).detail?.status
      if (status === 'failed') setProblem('AR could not start on this device or browser.')
      else if (status === 'session-started') setProblem('')
    }

    viewer.addEventListener('load', onLoad)
    viewer.addEventListener('error', onError)
    viewer.addEventListener('ar-status', onArStatus)

    host.appendChild(viewer)
    viewerRef.current = viewer
    return () => {
      viewer.removeEventListener('load', onLoad)
      viewer.removeEventListener('error', onError)
      viewer.removeEventListener('ar-status', onArStatus)
      viewerRef.current = null
      viewer.remove()
    }
  }, [src, alt])

  function triggerAr() {
    const viewer = viewerRef.current
    if (!viewer?.activateAR) return
    void viewer.activateAR().catch(() => {
      setProblem('Could not launch AR directly. Tap the "View in AR" button inside the 3D card above.')
    })
  }

  return (
    <div className="space-y-3">
      <div ref={hostRef} />
      {!loaded && (
        <p role="status" className="text-xs text-[#dd8bf6]">
          Preparing 3D model for phone AR (Scene Viewer / Quick Look)...
        </p>
      )}
      {loaded && canAr && (
        <Button onClick={triggerAr}>Open Phone AR Camera Now</Button>
      )}
      {problem && (
        <Notice tone="warning">{problem}</Notice>
      )}
      <p className="text-xs text-[#b2b0b7]">
        Uses Apple AR Quick Look on iPhone/iPad and Google Scene Viewer or WebXR on Android phones.
      </p>
    </div>
  )
}

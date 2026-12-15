import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PlinkmindMark } from '../components/layout/PlinkmindMark'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { StatusBadge } from '../components/ui/StatusBadge'
import { ArSessionEngine } from '../features/lab/ArSessionEngine'
import type { ArLoadResult, ArPhase } from '../features/lab/ArSessionEngine'
import { AudioControls } from '../features/publishing/AudioControls'
import { DeviceCheck } from '../features/publishing/DeviceCheck'
import { checkImmersiveAr } from '../features/publishing/environment'
import { isValidSlug } from '../features/publishing/experienceUrl'
import { usePublicExperience } from '../features/publishing/usePublicExperience'
import type { ViewData } from '../features/publishing/viewData'
import { isWebGLAvailable } from '../lib/utils/webgl'

// While AR is running, taps on these controls must not also place the scene.
function blockXrSelect(element: HTMLElement | null) {
  element?.addEventListener('beforexrselect', (event) => event.preventDefault())
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-4">
        <PlinkmindMark />
        <span className="text-xl font-light tracking-tight">Plinkmind</span>
      </header>
      <main className="mx-auto max-w-4xl space-y-4 px-4 pb-12">{children}</main>
    </div>
  )
}

const phaseText: Record<ArPhase, string> = {
  idle: '',
  searching: 'Move your phone slowly so it can find the floor or a table.',
  aiming: 'Surface found. Tap the screen to place the scene.',
  placed: 'Placed. Walk around it, and use the controls below.',
}

type LoadState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; result: ArLoadResult }

type ContentProps = {
  slug: string
  title: string
  urls: Map<string, string>
  view: ViewData
  allowScale: boolean
  allowRotate: boolean
}

function ArLabContent({ slug, title, urls, view, allowScale, allowRotate }: ContentProps) {
  const engineRef = useRef<ArSessionEngine | null>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<ArPhase>('idle')
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [supported, setSupported] = useState<'checking' | 'yes' | 'no'>('checking')
  const [startError, setStartError] = useState('')
  const [size, setSize] = useState(1)
  const [yaw, setYaw] = useState(0)

  useEffect(() => {
    let ignore = false
    void checkImmersiveAr().then((ok) => {
      if (!ignore) setSupported(ok ? 'yes' : 'no')
    })
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let engine: ArSessionEngine
    try {
      engine = new ArSessionEngine({ onPhase: setPhase })
    } catch (error) {
      console.error('WebGL initialization failed for AR', error)
      Promise.resolve().then(() => setLoad({ status: 'error' }))
      return
    }
    engineRef.current = engine
    let ignore = false

    engine
      .load(view.visuals, urls)
      .then((result) => {
        if (!ignore) setLoad({ status: 'ready', result })
      })
      .catch((error: unknown) => {
        console.error('The AR scene could not be prepared', error)
        if (!ignore) setLoad({ status: 'error' })
      })

    return () => {
      ignore = true
      engine.dispose()
      engineRef.current = null
    }
  }, [view.visuals, urls])

  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay || phase !== 'placed') return

    let dragX: number | null = null
    let startPinchDist: number | null = null
    let startScale = size

    const pinchDist = (touches: TouchList) =>
      Math.hypot(touches[0]!.clientX - touches[1]!.clientX, touches[0]!.clientY - touches[1]!.clientY)

    function onTouchStart(event: TouchEvent) {
      if ((event.target as HTMLElement | null)?.closest('[data-ar-controls="true"]')) return
      if (event.touches.length === 1) {
        dragX = event.touches[0]!.clientX
        startPinchDist = null
      } else if (event.touches.length === 2) {
        dragX = null
        startPinchDist = pinchDist(event.touches)
        startScale = size
      }
    }

    function onTouchMove(event: TouchEvent) {
      if ((event.target as HTMLElement | null)?.closest('[data-ar-controls="true"]')) return
      if (allowRotate && event.touches.length === 1 && dragX !== null && engineRef.current) {
        const dx = event.touches[0]!.clientX - dragX
        dragX = event.touches[0]!.clientX
        setYaw((prev) => engineRef.current?.setYaw(prev + dx * 0.5) ?? prev)
      } else if (allowScale && event.touches.length === 2 && startPinchDist && startPinchDist > 0 && engineRef.current) {
        const ratio = pinchDist(event.touches) / startPinchDist
        setSize(engineRef.current.setUserScale(startScale * ratio))
      }
    }

    function onTouchEnd() {
      dragX = null
      startPinchDist = null
    }

    overlay.addEventListener('touchstart', onTouchStart, { passive: true })
    overlay.addEventListener('touchmove', onTouchMove, { passive: true })
    overlay.addEventListener('touchend', onTouchEnd)
    return () => {
      overlay.removeEventListener('touchstart', onTouchStart)
      overlay.removeEventListener('touchmove', onTouchMove)
      overlay.removeEventListener('touchend', onTouchEnd)
    }
  }, [phase, size, allowRotate, allowScale])

  async function handleStart() {
    const engine = engineRef.current
    const overlay = overlayRef.current
    if (!engine || !overlay) return
    setStartError('')
    try {
      await engine.start(overlay)
    } catch (error) {
      console.error('AR could not start', error)
      setStartError(
        'AR could not start. Check that camera access is allowed and that Google Play Services for AR is installed.',
      )
    }
  }

  function handleSize(value: number) {
    setSize(value)
    engineRef.current?.setUserScale(value)
  }

  function handleYaw(value: number) {
    setYaw(value)
    engineRef.current?.setYaw(value)
  }

  const canStart = supported === 'yes' && load.status === 'ready' && load.result.loaded > 0

  return (
    <Frame>
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="break-words text-2xl font-semibold">{title}</h1>
          <StatusBadge tone="planned" label="Experimental" />
        </div>
        <p className="mt-1 text-sm text-neutral-700">
          A test of our own AR player. It places the whole scene on a surface. It is not a supported
          feature yet.
        </p>
      </div>

      {supported === 'no' && (
        <Notice tone="warning" title="This browser cannot start WebXR AR">
          WebXR AR needs Chrome on an Android phone with Google Play Services for AR, over HTTPS. On
          iPhone, the normal page uses Apple's AR Quick Look instead.
        </Notice>
      )}

      {load.status === 'loading' && <p role="status">Preparing the scene...</p>}
      {load.status === 'error' && (
        <Notice tone="error" title="Could not start 3D graphics in this browser">
          Your browser rejected a WebGL context (closing extra browser tabs or using Open Quick Look /
          Scene Viewer on the main experience page may help).
        </Notice>
      )}
      {load.status === 'ready' && (
        <div className="space-y-2">
          <p className="text-sm">
            {load.result.loaded} model(s) ready
            {load.result.failed > 0 && `, ${load.result.failed} could not be loaded`}.
          </p>
          {load.result.autoFitted && (
            <p className="text-sm">
              This model's real size looks unusual, so it was resized to about 1 meter. Use the size
              slider to change it.
            </p>
          )}
        </div>
      )}

      {startError && <Notice tone="error">{startError}</Notice>}

      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!canStart} onClick={() => void handleStart()}>
          Start AR
        </Button>
        <Link to={`/experience/${slug}`} className="text-sm font-medium text-brand-link underline">
          Open the normal page
        </Link>
      </div>

      <DeviceCheck />

      {/* The AR overlay. Outside an AR session it is empty and does not block anything. */}
      <div
        ref={overlayRef}
        className={`fixed inset-0 z-50 ${phase === 'placed' ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        {phase !== 'idle' && (
          <div
            ref={blockXrSelect}
            data-ar-controls="true"
            className="border-flash pointer-events-auto absolute inset-x-3 bottom-3 space-y-3 rounded-2xl p-4 text-white backdrop-blur-md"
          >
            <p role="status" className="text-sm font-medium">{phaseText[phase]}</p>

            {phase === 'placed' && (
              <>
                {allowScale && (
                  <div>
                    <label htmlFor="ar-size" className="block text-sm font-medium">
                      Size: x{size.toFixed(2)}
                    </label>
                    <input
                      id="ar-size"
                      type="range"
                      min={0.1}
                      max={3}
                      step={0.05}
                      value={size}
                      onChange={(event) => handleSize(Number(event.target.value))}
                      className="w-full accent-[#dd8bf6]"
                    />
                  </div>
                )}
                {allowRotate && (
                  <div>
                    <label htmlFor="ar-rotate" className="block text-sm font-medium">
                      Rotate: {Math.round(yaw)} degrees
                    </label>
                    <input
                      id="ar-rotate"
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={yaw}
                      onChange={(event) => handleYaw(Number(event.target.value))}
                      className="w-full accent-[#dd8bf6]"
                    />
                  </div>
                )}
              </>
            )}

            <div className="flex flex-wrap gap-2">
              {phase === 'placed' && (
                <Button variant="outline" onClick={() => engineRef.current?.resetPlacement()}>
                  Place again
                </Button>
              )}
              <Button variant="outline" onClick={() => engineRef.current?.end()}>
                Exit AR
              </Button>
            </div>

            <AudioControls items={view.audioItems} />
          </div>
        )}
      </div>
    </Frame>
  )
}

export function ArLabPage() {
  const { slug } = useParams()
  const valid = slug !== undefined && isValidSlug(slug)
  const state = usePublicExperience(valid ? slug : undefined)
  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGLAvailable())

  // Android Chrome sometimes releases previous route GPU slots one tick after navigation.
  useEffect(() => {
    if (webglOk) return
    const timer = window.setTimeout(() => {
      if (isWebGLAvailable()) setWebglOk(true)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [webglOk])

  if (!valid || state.status === 'not-found') {
    return (
      <Frame>
        <h1 className="text-2xl font-semibold text-white">This experience is not available</h1>
        <p className="text-sm text-[#b2b0b7]">The link may be wrong, or the creator has unpublished it.</p>
      </Frame>
    )
  }
  if (state.status === 'loading') {
    return (
      <Frame>
        <p role="status" className="text-sm text-[#dd8bf6]">Loading the experience...</p>
      </Frame>
    )
  }
  if (state.status === 'error') {
    return (
      <Frame>
        <Notice tone="error" title="Could not open this experience">{state.message}</Notice>
      </Frame>
    )
  }
  if (!webglOk) {
    return (
      <Frame>
        <Notice tone="warning" title="3D graphics temporarily unavailable">
          This phone browser could not allocate a WebGL context right now. Try closing unused browser
          tabs, tapping Retry, or opening Quick Look / Scene Viewer on the main experience page.
        </Notice>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setWebglOk(isWebGLAvailable())}>Retry WebGL</Button>
          <Link to={`/experience/${state.experience.slug}`} className="btn-ice inline-flex items-center px-5 py-2.5 text-sm font-medium">
            Back to experience page
          </Link>
        </div>
      </Frame>
    )
  }

  return (
    <ArLabContent
      slug={state.experience.slug}
      title={state.experience.title}
      urls={state.urls}
      view={state.view}
      allowScale={state.experience.scene.settings?.allowViewerScale !== false}
      allowRotate={state.experience.scene.settings?.allowViewerRotate !== false}
    />
  )
}
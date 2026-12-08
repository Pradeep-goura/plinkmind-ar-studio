import { lazy, Suspense, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PlinkmindMark } from '../components/layout/PlinkmindMark'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { formatBytes } from '../features/assets/fileRules'
import { drawQrCardCanvas } from '../features/ar/qrCard'
import { TRACKING_MODE_LABELS } from '../features/projects/trackingModes'
import { AudioControls } from '../features/publishing/AudioControls'
import { DeviceCheck } from '../features/publishing/DeviceCheck'
import { detectInAppBrowser } from '../features/publishing/environment'
import { buildExperienceUrl, isValidSlug } from '../features/publishing/experienceUrl'
import { recordExperienceEvent } from '../features/publishing/publicApi'
import { usePublicExperience } from '../features/publishing/usePublicExperience'
import type { PublicExperienceState } from '../features/publishing/usePublicExperience'

// Heavy 3D and AR players are lazy-loaded so the main page stays lightweight.
const PublicStage = lazy(() => import('../features/publishing/PublicStage'))
const ArLauncher = lazy(() => import('../features/publishing/ArLauncher'))
const ImageArPlayer = lazy(() => import('../features/ar/ImageArPlayer'))
const Ar360Player = lazy(() => import('../features/ar/Ar360Player'))
const FaceArPlayer = lazy(() => import('../features/ar/FaceArPlayer'))

const HEAVY_MODEL_BYTES = 15 * 1024 * 1024

type ReadyState = Extract<PublicExperienceState, { status: 'ready' }>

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

function NotAvailable() {
  return (
    <Frame>
      <h1 className="text-2xl font-semibold">This experience is not available</h1>
      <p>The link may be wrong, or the creator has unpublished it.</p>
    </Frame>
  )
}

function ExperienceView({ ready }: { ready: ReadyState }) {
  const { experience, urls, view } = ready
  const [mode, setMode] = useState<'stage' | 'ar'>('stage')

  useEffect(() => {
    recordExperienceEvent(experience.slug, 'view')
  }, [experience.slug])

  const totalModelBytes = experience.assets
    .filter((asset) => asset.kind === 'model')
    .reduce((sum, asset) => sum + asset.sizeBytes, 0)
  const heavy = totalModelBytes > HEAVY_MODEL_BYTES
  // Large models are not downloaded until the visitor asks, so a weak phone cannot crash on arrival.
  const [stageStarted, setStageStarted] = useState(!heavy)
  const inApp = detectInAppBrowser(navigator.userAgent)
  const experienceUrl = buildExperienceUrl(window.location.origin, experience.slug)
  const hasVisibleVisual = view.visuals.some((item) => item.visible)

  function downloadQrCard() {
    const canvas = drawQrCardCanvas(experienceUrl, experience.slug, experience.title)
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `plinkmind-ar-card-${experience.slug}.png`
    link.click()
  }

  return (
    <Frame>
      <div>
        <h1 className="break-words text-2xl font-semibold">{experience.title}</h1>
        <p className="text-sm text-neutral-700">
          {TRACKING_MODE_LABELS[experience.trackingMode]} · version {experience.version}
        </p>
      </div>

      {inApp && (
        <Notice tone="warning" title={`You opened this inside ${inApp}`}>
          AR, camera, and sound often do not work in a browser inside another app. Open this page
          in Safari (iPhone) or Chrome (Android) from the app's menu.
        </Notice>
      )}

      {heavy && (
        <Notice tone="warning" title="This experience has large models">
          The models are {formatBytes(totalModelBytes)} in total. They can be slow, or fail, on older
          phones.
        </Notice>
      )}

      {view.missing.size > 0 && (
        <Notice tone="warning">Some parts of this experience could not be loaded.</Notice>
      )}

      {mode === 'stage' ? (
        stageStarted ? (
          <Suspense fallback={<p role="status">Loading the 3D view...</p>}>
            <PublicStage models={view.visuals} urls={urls} missing={view.missing} />
          </Suspense>
        ) : (
          <div className="grid min-h-[200px] place-items-center rounded-card bg-brand-paper p-6 text-center">
            <div>
              <p className="mb-3 text-sm">The 3D view is a large download, so it loads only when you ask.</p>
              <Button onClick={() => setStageStarted(true)}>Load the 3D view</Button>
            </div>
          </div>
        )
      ) : (
        <section aria-labelledby="ar-heading" className="rounded-card bg-brand-paper p-4">
          <h2 id="ar-heading" className="text-lg font-semibold">AR view</h2>
          {view.arModel && (
            <>
              <p className="mb-3 mt-1 text-sm">
                Place "{view.arModel.name}" on a floor or table with your phone camera.
              </p>
              <Suspense fallback={<p role="status">Preparing AR...</p>}>
                <ArLauncher src={view.arModel.url} alt={view.arModel.name} />
              </Suspense>
            </>
          )}
          <div className="mt-3">
            <Button variant="outline" onClick={() => setMode('stage')}>Back to the 3D view</Button>
          </div>
        </section>
      )}

      <AudioControls items={view.audioItems} />

      {experience.trackingMode === 'surface' && mode === 'stage' && (
        <section aria-labelledby="ar-card-heading" className="rounded-card bg-brand-paper p-4">
          <h2 id="ar-card-heading" className="text-lg font-semibold">View in AR</h2>
          {view.arModel ? (
            <div className="mt-2 space-y-3">
              <p className="text-sm">
                Opening the AR view replaces the 3D view above, so your phone only keeps one copy of
                the model in memory.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    recordExperienceEvent(experience.slug, 'ar_start')
                    setMode('ar')
                  }}
                >
                  Open Quick Look / Scene Viewer
                </Button>
                <Link
                  to={`/lab/ar/${experience.slug}`}
                  className="inline-flex items-center rounded-md border border-neutral-500 px-4 py-2 text-sm font-medium hover:bg-black/5"
                >
                  Open WebXR full-scene AR
                </Link>
              </div>
              <p className="text-xs text-neutral-700">
                Use WebXR full-scene AR on Android Chrome to place multiple models, images, and videos
                with editor transforms and pinch/rotate gestures. Use Quick Look on iPhone.
              </p>
            </div>
          ) : hasVisibleVisual ? (
            <div className="mt-2 space-y-2">
              <p className="text-sm">Place your scene (images/videos) on a real surface in WebXR:</p>
              <Link
                to={`/lab/ar/${experience.slug}`}
                className="inline-flex items-center rounded-md bg-brand-ink px-4 py-2 text-sm font-medium text-brand-paper"
              >
                Open WebXR full-scene AR
              </Link>
            </div>
          ) : (
            <p className="mt-1 text-sm">This experience has no visible 3D object to show in AR.</p>
          )}
        </section>
      )}

      {(experience.trackingMode === 'image' || experience.trackingMode === 'qr') && hasVisibleVisual && (
        <section aria-labelledby="ar-tracker-heading" className="space-y-3 rounded-card bg-brand-paper p-4">
          <h2 id="ar-tracker-heading" className="text-lg font-semibold">
            {experience.trackingMode === 'qr' ? 'QR code recognition AR' : 'Photo recognition AR'}
          </h2>
          {experience.trackingMode === 'image' && view.targetImageUrl && (
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={view.targetImageUrl}
                alt="Target image"
                className="h-24 w-24 rounded-md border border-neutral-300 object-cover"
              />
              <p className="max-w-md text-sm text-neutral-700">
                Point your camera at this picture after starting AR.
              </p>
            </div>
          )}
          {experience.trackingMode === 'qr' && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-neutral-700">
                Point your camera at the printed AR QR Card for this experience.
              </p>
              <Button variant="outline" onClick={downloadQrCard}>Download AR QR Card</Button>
            </div>
          )}
          <Suspense fallback={<p role="status">Loading AR tracker...</p>}>
            <ImageArPlayer
              mode={experience.trackingMode}
              slug={experience.slug}
              title={experience.title}
              targetImageUrl={view.targetImageUrl}
              experienceUrl={experienceUrl}
              visuals={view.visuals}
              urls={urls}
              onArStart={() => recordExperienceEvent(experience.slug, 'ar_start')}
              onTargetFound={() => recordExperienceEvent(experience.slug, 'target_found')}
            />
          </Suspense>
        </section>
      )}

      {experience.trackingMode === 'ar360' && hasVisibleVisual && (
        <section aria-labelledby="ar-360-heading" className="space-y-3 rounded-card bg-brand-paper p-4">
          <h2 id="ar-360-heading" className="text-lg font-semibold">AR 360°</h2>
          <p className="text-sm text-neutral-700">
            Explore the scene all around you using your phone motion sensors or by dragging.
          </p>
          <Suspense fallback={<p role="status">Loading 360° player...</p>}>
            <Ar360Player
              visuals={view.visuals}
              urls={urls}
              onArStart={() => recordExperienceEvent(experience.slug, 'ar_start')}
            />
          </Suspense>
        </section>
      )}

      {experience.trackingMode === 'face' && hasVisibleVisual && (
        <section aria-labelledby="ar-face-heading" className="space-y-3 rounded-card bg-brand-paper p-4">
          <h2 id="ar-face-heading" className="text-lg font-semibold">Face Tracking AR</h2>
          <p className="text-sm text-neutral-700">
            Uses your selfie camera to anchor this scene to your face.
          </p>
          <Suspense fallback={<p role="status">Loading Face AR...</p>}>
            <FaceArPlayer
              visuals={view.visuals}
              urls={urls}
              onArStart={() => recordExperienceEvent(experience.slug, 'ar_start')}
              onTargetFound={() => recordExperienceEvent(experience.slug, 'target_found')}
            />
          </Suspense>
        </section>
      )}

      <DeviceCheck />
    </Frame>
  )
}

export function PublicExperiencePage() {
  const { slug } = useParams()
  const valid = slug !== undefined && isValidSlug(slug)
  const state = usePublicExperience(valid ? slug : undefined)

  if (!valid || state.status === 'not-found') return <NotAvailable />

  if (state.status === 'loading') {
    return (
      <Frame>
        <p role="status">Loading the experience...</p>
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

  return <ExperienceView ready={state} />
}

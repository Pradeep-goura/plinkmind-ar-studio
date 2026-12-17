import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PlinkmindMark } from '../components/layout/PlinkmindMark'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { formatBytes } from '../features/assets/fileRules'
import { drawQrCardCanvas } from '../features/ar/qrCard'
import { getSubScenes } from '../features/editor/sceneOps'
import { TRACKING_MODE_LABELS } from '../features/projects/trackingModes'
import { AudioControls } from '../features/publishing/AudioControls'
import { DeviceCheck } from '../features/publishing/DeviceCheck'
import { checkImmersiveAr, detectInAppBrowser, detectPlatform } from '../features/publishing/environment'
import { buildExperienceUrl, isValidSlug } from '../features/publishing/experienceUrl'
import { recordExperienceEvent } from '../features/publishing/publicApi'
import { usePublicExperience } from '../features/publishing/usePublicExperience'
import type { PublicExperienceState } from '../features/publishing/usePublicExperience'
import { buildViewData } from '../features/publishing/viewData'

const PublicStage = lazy(() => import('../features/publishing/PublicStage'))
const ArLauncher = lazy(() => import('../features/publishing/ArLauncher'))
const ImageArPlayer = lazy(() => import('../features/ar/ImageArPlayer'))
const Ar360Player = lazy(() => import('../features/ar/Ar360Player'))
const FaceArPlayer = lazy(() => import('../features/ar/FaceArPlayer'))
const GeoArPlayer = lazy(() => import('../features/ar/GeoArPlayer'))

const HEAVY_MODEL_BYTES = 15 * 1024 * 1024

type ReadyState = Extract<PublicExperienceState, { status: 'ready' }>

function Frame({
  embed,
  whiteLabel,
  brandColor,
  children,
}: {
  embed?: boolean
  whiteLabel?: boolean
  brandColor?: string
  children: ReactNode
}) {
  if (embed) {
    return <main className="mx-auto max-w-5xl space-y-3 p-3">{children}</main>
  }
  return (
    <div className="min-h-screen">
      {!whiteLabel && (
        <header className="nav-scrim sticky top-0 z-20 border-b border-white/10">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5">
            <Link to="/" className="flex items-center gap-3">
              <PlinkmindMark size={28} />
              <span className="font-display text-lg font-light tracking-tight text-white">Plinkmind</span>
            </Link>
            <span
              className="font-mono text-[11px] uppercase tracking-[0.14em]"
              style={{ color: brandColor ?? '#dd8bf6' }}
            >
              WebAR
            </span>
          </div>
        </header>
      )}
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 pb-14">{children}</main>
    </div>
  )
}

function NotAvailable({ embed }: { embed?: boolean }) {
  return (
    <Frame embed={embed}>
      <div className="border-flash rounded-[1.5rem] p-8">
        <h1 className="text-2xl font-medium text-white">This experience is not available</h1>
        <p className="mt-2 text-sm text-[#b2b0b7]">The link may be wrong, or the creator has unpublished it.</p>
      </div>
    </Frame>
  )
}

function ExperienceView({ ready, embed }: { ready: ReadyState; embed: boolean }) {
  const { experience, urls, view: baseView } = ready
  const [mode, setMode] = useState<'stage' | 'ar'>('stage')
  const triggerAudioRef = useRef<HTMLAudioElement | null>(null)
  const subScenes = useMemo(() => getSubScenes(experience.scene), [experience.scene])
  const [activeSceneIndex, setActiveSceneIndex] = useState(() =>
    Math.min(experience.scene.activeSceneIndex ?? 0, subScenes.length - 1),
  )
  const [visibilityOverrides, setVisibilityOverrides] = useState<Record<string, boolean>>({})

  const activeSubScene = subScenes[activeSceneIndex] ?? subScenes[0]!

  const activeScene = useMemo(
    () => ({
      ...experience.scene,
      objects: activeSubScene.objects.map((obj) =>
        Object.prototype.hasOwnProperty.call(visibilityOverrides, obj.id)
          ? { ...obj, visible: visibilityOverrides[obj.id]! }
          : obj,
      ),
      timedActions: activeSubScene.timedActions ?? experience.scene.timedActions,
    }),
    [experience.scene, activeSubScene, visibilityOverrides],
  )

  const assetKinds = useMemo(
    () => new Map(experience.assets.map((a) => [a.id, a.kind])),
    [experience.assets],
  )
  const view = useMemo(
    () =>
      subScenes.length > 1 || Object.keys(visibilityOverrides).length > 0
        ? buildViewData(activeScene, urls, baseView.missing, assetKinds)
        : baseView,
    [subScenes.length, visibilityOverrides, activeScene, urls, baseView, assetKinds],
  )

  const handleToggleTarget = useCallback((objectId: string, action: 'show' | 'hide' | 'toggle') => {
    setVisibilityOverrides((prev) => {
      const current = prev[objectId] ?? activeSubScene.objects.find((o) => o.id === objectId)?.visible ?? true
      return {
        ...prev,
        [objectId]: action === 'show' ? true : action === 'hide' ? false : !current,
      }
    })
  }, [activeSubScene.objects])

  const handleGoToScene = useCallback(
    (sceneId: string) => {
      const idx = subScenes.findIndex((s) => s.id === sceneId)
      if (idx >= 0) {
        setVisibilityOverrides({})
        setActiveSceneIndex(idx)
      }
    },
    [subScenes],
  )

  useEffect(() => {
    recordExperienceEvent(experience.slug, 'view')
    return () => {
      triggerAudioRef.current?.pause()
      triggerAudioRef.current = null
    }
  }, [experience.slug])

  const handlePlayAudio = useCallback(
    (audioId?: string) => {
      const target =
        (audioId ? view.audioItems.find((a) => a.id === audioId) : view.audioItems[0]) ??
        view.audioItems[0]
      if (!target) return
      triggerAudioRef.current?.pause()
      const audio = new Audio(target.url)
      audio.volume = target.volume
      audio.loop = target.loop
      triggerAudioRef.current = audio
      void audio.play().catch(() => undefined)
    },
    [view.audioItems],
  )

  useEffect(() => {
    const actions = activeScene.timedActions ?? []
    if (actions.length === 0) return
    const timers = actions.map((item) =>
      window.setTimeout(() => {
        if (item.action === 'play-audio') handlePlayAudio(item.audioId)
        else if (item.action === 'go-to-scene' && item.targetSceneId) handleGoToScene(item.targetSceneId)
        else if (item.targetObjectId) {
          handleToggleTarget(
            item.targetObjectId,
            item.action === 'show-object' ? 'show' : item.action === 'hide-object' ? 'hide' : 'toggle',
          )
        }
      }, item.delaySeconds * 1000),
    )
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [activeScene.timedActions, activeSceneIndex, handleGoToScene, handlePlayAudio, handleToggleTarget])

  const totalModelBytes = experience.assets
    .filter((asset) => asset.kind === 'model')
    .reduce((sum, asset) => sum + asset.sizeBytes, 0)
  const heavy = totalModelBytes > HEAVY_MODEL_BYTES
  const [stageStarted, setStageStarted] = useState(!heavy)
  const [webxrOk, setWebxrOk] = useState<boolean | null>(null)
  const [copiedUrl, setCopiedUrl] = useState(false)
  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints)
  const inApp = detectInAppBrowser(navigator.userAgent)
  const experienceUrl = buildExperienceUrl(window.location.origin, experience.slug)

  useEffect(() => {
    let ignore = false
    void checkImmersiveAr().then((ok) => {
      if (!ignore) setWebxrOk(ok)
    })
    return () => {
      ignore = true
    }
  }, [])
  const hasVisibleVisual = view.visuals.some((item) => item.visible)
  const loadingTitle = experience.scene.settings?.loadingTitle || 'Loading 3D view...'
  const whiteLabel = experience.scene.settings?.hidePlinkmindBranding === true
  const brandColor = experience.scene.settings?.brandColor

  function downloadQrCard() {
    const label = experience.scene.settings?.qrCardFooter?.trim() || experience.title
    const canvas = drawQrCardCanvas(experienceUrl, experience.slug, label)
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `plinkmind-ar-card-${experience.slug}.png`
    link.click()
  }

  return (
    <Frame embed={embed} whiteLabel={whiteLabel} brandColor={brandColor}>
      {!embed && (
        <div>
          <p className="text-eyebrow" style={brandColor ? { color: brandColor } : undefined}>
            {TRACKING_MODE_LABELS[experience.trackingMode]}
          </p>
          <h1 className="mt-1 break-words text-2xl font-medium text-white md:text-3xl">{experience.title}</h1>
          <p className="mt-1 font-mono text-xs text-[#b2b0b7]">Version {experience.version}</p>
        </div>
      )}

      {subScenes.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {subScenes.map((sub, idx) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => {
                setVisibilityOverrides({})
                setActiveSceneIndex(idx)
              }}
              style={idx === activeSceneIndex && brandColor ? { borderColor: brandColor, color: brandColor } : undefined}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                idx === activeSceneIndex
                  ? 'border border-[#dd8bf6]/60 bg-[#915cff]/20 text-[#dd8bf6]'
                  : 'border border-white/15 bg-white/[0.03] text-[#b2b0b7] hover:text-white'
              }`}
            >
              {idx + 1}. {sub.name}
            </button>
          ))}
        </div>
      )}

      {inApp && (
        <Notice tone="warning" title={`You opened this inside ${inApp}`}>
          <p>
            AR, camera, and sound often do not work inside an in-app browser. Open this link in
            Safari (iPhone) or Chrome (Android).
          </p>
          <Button
            variant="outline"
            className="mt-2 px-3.5 py-1 text-xs"
            onClick={() => {
              void navigator.clipboard?.writeText(experienceUrl).then(
                () => setCopiedUrl(true),
                () => undefined,
              )
            }}
          >
            {copiedUrl ? 'Link copied! Paste in Safari or Chrome' : 'Copy experience link'}
          </Button>
        </Notice>
      )}

      {heavy && (
        <Notice tone="warning" title="Large 3D models detected">
          The models are {formatBytes(totalModelBytes)} total and may load slowly on older phones.
        </Notice>
      )}

      {view.missing.size > 0 && (
        <Notice tone="warning">Some parts of this experience could not be loaded.</Notice>
      )}

      {mode === 'stage' ? (
        stageStarted ? (
          <Suspense
            fallback={
              <p role="status" className="border-flash rounded-2xl p-6 text-sm text-[#dd8bf6]">
                {loadingTitle}
              </p>
            }
          >
            <PublicStage
              models={view.visuals}
              urls={urls}
              missing={view.missing}
              settings={experience.scene.settings}
              onPlayAudio={handlePlayAudio}
              onToggleTarget={handleToggleTarget}
              onGoToScene={handleGoToScene}
              compact={embed}
            />
          </Suspense>
        ) : (
          <div className="border-flash grid min-h-[220px] place-items-center rounded-[1.5rem] p-6 text-center">
            <div>
              <p className="mb-4 text-sm text-[#b2b0b7]">
                This 3D scene is {formatBytes(totalModelBytes)}. Tap below when ready to load.
              </p>
              <Button onClick={() => setStageStarted(true)}>Load 3D experience</Button>
            </div>
          </div>
        )
      ) : (
        <section aria-labelledby="ar-heading" className="border-flash rounded-[1.5rem] p-5">
          <h2 id="ar-heading" className="text-lg font-medium text-white">AR view</h2>
          {view.arModel && (
            <>
              <p className="mb-3 mt-1 text-sm text-[#b2b0b7]">
                Place &ldquo;{view.arModel.name}&rdquo; on a floor or table with your phone camera.
              </p>
              <Suspense fallback={<p role="status" className="text-sm text-[#dd8bf6]">Preparing AR...</p>}>
                <ArLauncher src={view.arModel.url} alt={view.arModel.name} />
              </Suspense>
            </>
          )}
          <div className="mt-4">
            <Button variant="outline" onClick={() => setMode('stage')}>Back to 3D view</Button>
          </div>
        </section>
      )}

      {!embed && <AudioControls items={view.audioItems} />}

      {!embed && experience.trackingMode === 'surface' && mode === 'stage' && (
        <section aria-labelledby="ar-card-heading" className="border-flash rounded-[1.5rem] p-5">
          <h2 id="ar-card-heading" className="text-lg font-medium text-white">Launch Surface AR</h2>
          {view.arModel ? (
            <div className="mt-2 space-y-3">
              <p className="text-sm text-[#b2b0b7]">
                {platform === 'ios'
                  ? 'Place this 3D experience in your room with Apple AR Quick Look in Safari.'
                  : 'Place this experience in your space via Scene Viewer / Quick Look or WebXR whole-scene mode.'}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => {
                    recordExperienceEvent(experience.slug, 'ar_start')
                    setMode('ar')
                  }}
                >
                  {platform === 'ios' ? 'Open iPhone AR (Quick Look)' : 'Open Quick Look / Scene Viewer'}
                </Button>
                {platform !== 'ios' && webxrOk !== false && (
                  <Link
                    to={`/lab/ar/${experience.slug}`}
                    className="btn-ice inline-flex items-center px-5 py-2.5 text-sm font-medium"
                  >
                    Open WebXR full-scene AR
                  </Link>
                )}
              </div>
              <p className="text-xs text-[#8f8c97]">
                {platform === 'ios'
                  ? 'Note: Safari on iPhone uses Apple AR Quick Look instead of WebXR.'
                  : 'Scene Viewer opens Google AR on supported Android phones; WebXR places multi-object scenes with shapes, 3D text, and pinch/rotate gestures on Android Chrome.'}
              </p>
            </div>
          ) : hasVisibleVisual ? (
            <div className="mt-2 space-y-3">
              {platform === 'ios' ? (
                <p className="text-sm text-amber-200/90">
                  iPhone Quick Look requires at least one uploaded 3D GLB model. For images, text, or
                  videos without a 3D GLB, switch the project mode to QR, Photo, or 360° AR so it runs
                  directly inside Safari&apos;s camera.
                </p>
              ) : (
                <>
                  <p className="text-sm text-[#b2b0b7]">Place your scene in WebXR surface AR:</p>
                  <Link
                    to={`/lab/ar/${experience.slug}`}
                    className="btn-flash inline-flex items-center px-5 py-2.5 text-sm font-medium"
                  >
                    Open WebXR full-scene AR
                  </Link>
                </>
              )}
            </div>
          ) : (
            <p className="mt-1 text-sm text-[#b2b0b7]">This experience has no visible 3D object to show in AR.</p>
          )}
        </section>
      )}

      {!embed && (experience.trackingMode === 'image' || experience.trackingMode === 'qr') && hasVisibleVisual && (
        <section aria-labelledby="ar-tracker-heading" className="border-flash space-y-3 rounded-[1.5rem] p-5">
          <h2 id="ar-tracker-heading" className="text-lg font-medium text-white">
            {experience.trackingMode === 'qr' ? 'QR code recognition AR' : 'Photo recognition AR'}
          </h2>
          {experience.trackingMode === 'image' && view.targetImageUrl && (
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={view.targetImageUrl}
                alt="Target image"
                className="h-24 w-24 rounded-xl border border-white/15 object-cover"
              />
              <p className="max-w-md text-sm text-[#b2b0b7]">
                Point your camera at this picture after starting AR.
              </p>
            </div>
          )}
          {experience.trackingMode === 'qr' && (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-[#b2b0b7]">
                Point your camera at the printed AR QR Card for this experience.
              </p>
              <Button variant="outline" onClick={downloadQrCard}>Download AR QR Card</Button>
            </div>
          )}
          <Suspense fallback={<p role="status" className="text-sm text-[#dd8bf6]">Loading AR tracker...</p>}>
            <ImageArPlayer
              mode={experience.trackingMode}
              slug={experience.slug}
              title={experience.title}
              targetImageUrl={view.targetImageUrl}
              experienceUrl={experienceUrl}
              visuals={view.visuals}
              urls={urls}
              settings={experience.scene.settings}
              onPlayAudio={handlePlayAudio}
              onGoToScene={handleGoToScene}
              onArStart={() => recordExperienceEvent(experience.slug, 'ar_start')}
              onTargetFound={() => recordExperienceEvent(experience.slug, 'target_found')}
            />
          </Suspense>
        </section>
      )}

      {!embed && experience.trackingMode === 'ar360' && hasVisibleVisual && (
        <section aria-labelledby="ar-360-heading" className="border-flash space-y-3 rounded-[1.5rem] p-5">
          <h2 id="ar-360-heading" className="text-lg font-medium text-white">AR 360°</h2>
          <p className="text-sm text-[#b2b0b7]">
            Explore the scene all around you using phone motion sensors, a 360° dome, or drag-to-look.
          </p>
          <Suspense fallback={<p role="status" className="text-sm text-[#dd8bf6]">Loading 360° player...</p>}>
            <Ar360Player
              title={experience.title}
              visuals={view.visuals}
              urls={urls}
              panoramaUrl={view.panoramaUrl}
              panoramaKind={view.panoramaKind}
              settings={experience.scene.settings}
              onPlayAudio={handlePlayAudio}
              onGoToScene={handleGoToScene}
              onArStart={() => recordExperienceEvent(experience.slug, 'ar_start')}
            />
          </Suspense>
        </section>
      )}

      {!embed && experience.trackingMode === 'face' && hasVisibleVisual && (
        <section aria-labelledby="ar-face-heading" className="border-flash space-y-3 rounded-[1.5rem] p-5">
          <h2 id="ar-face-heading" className="text-lg font-medium text-white">Face Tracking AR</h2>
          <p className="text-sm text-[#b2b0b7]">
            Uses your selfie camera to anchor this scene to your face.
          </p>
          <Suspense fallback={<p role="status" className="text-sm text-[#dd8bf6]">Loading Face AR...</p>}>
            <FaceArPlayer
              title={experience.title}
              visuals={view.visuals}
              urls={urls}
              settings={experience.scene.settings}
              onPlayAudio={handlePlayAudio}
              onGoToScene={handleGoToScene}
              onArStart={() => recordExperienceEvent(experience.slug, 'ar_start')}
              onTargetFound={() => recordExperienceEvent(experience.slug, 'target_found')}
            />
          </Suspense>
        </section>
      )}

      {!embed && experience.trackingMode === 'geo' && hasVisibleVisual && (
        <section aria-labelledby="ar-geo-heading" className="border-flash space-y-3 rounded-[1.5rem] p-5">
          <h2 id="ar-geo-heading" className="text-lg font-medium text-white">Geo Tracking AR</h2>
          <p className="text-sm text-[#b2b0b7]">
            Uses GPS coordinates and compass heading to guide you toward or anchor objects outdoors.
          </p>
          <Suspense fallback={<p role="status" className="text-sm text-[#dd8bf6]">Loading Geo AR...</p>}>
            <GeoArPlayer
              title={experience.title}
              visuals={view.visuals}
              urls={urls}
              settings={experience.scene.settings}
              tapHandlers={{
                onPlayAudio: handlePlayAudio,
                onToggleTarget: handleToggleTarget,
                onGoToScene: handleGoToScene,
              }}
              onArStart={() => recordExperienceEvent(experience.slug, 'ar_start')}
              onTargetFound={() => recordExperienceEvent(experience.slug, 'target_found')}
            />
          </Suspense>
        </section>
      )}

      {!embed && <DeviceCheck />}
    </Frame>
  )
}

export function PublicExperiencePage() {
  const { slug } = useParams()
  const [params] = useSearchParams()
  const embed = params.get('embed') === '1'
  const valid = slug !== undefined && isValidSlug(slug)
  const state = usePublicExperience(valid ? slug : undefined)

  if (!valid || state.status === 'not-found') return <NotAvailable embed={embed} />

  if (state.status === 'loading') {
    return (
      <Frame embed={embed}>
        <p role="status" className="p-6 text-sm text-[#dd8bf6]">Loading experience...</p>
      </Frame>
    )
  }

  if (state.status === 'error') {
    return (
      <Frame embed={embed}>
        <Notice tone="error" title="Could not open this experience">{state.message}</Notice>
      </Frame>
    )
  }

  return <ExperienceView ready={state} embed={embed} />
}

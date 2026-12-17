import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { Asset } from '../../types/asset'
import type { Project } from '../../types/project'
import { createAssetUrl } from '../assets/assetsApi'
import { drawQrCardCanvas } from '../ar/qrCard'
import { addVideo, setPanoramaAssetId, setSceneSettings, setTargetAssetId, setTransform } from './sceneOps'
import { FACE_LANDMARKS, isVisualObject } from './sceneSchema'
import type {
  AnchorOrientation,
  Ar360BackgroundMode,
  FaceLandmark,
  Scene,
  SceneObject,
  SceneSettings,
  SlamPlacement,
} from './sceneSchema'
import { inspectTargetImageTrackability } from './trackability'
import type { TrackabilityReport } from './trackability'

type ModeStudioBarProps = {
  project: Project
  scene: Scene
  assets: Asset[]
  selectedObject: SceneObject | undefined
  showGuide: boolean
  onToggleGuide: (show: boolean) => void
  onChange: (scene: Scene, key?: string) => void
}

const scoreTones = {
  strong: 'published',
  fair: 'info',
  weak: 'planned',
} as const

export function ModeStudioBar({
  project,
  scene,
  assets,
  selectedObject,
  showGuide,
  onToggleGuide,
  onChange,
}: ModeStudioBarProps) {
  const settings: Partial<SceneSettings> = scene.settings ?? {}
  const imageAssets = assets.filter((a) => a.kind === 'image')
  const videoAssets = assets.filter((a) => a.kind === 'video')
  const panoAssets = assets.filter((a) => a.kind === 'image' || a.kind === 'video')
  const [report, setReport] = useState<TrackabilityReport | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [gpsStatus, setGpsStatus] = useState<string | null>(null)

  function useCurrentGps() {
    if (!navigator.geolocation) {
      setGpsStatus('GPS unavailable here')
      return
    }
    setGpsStatus('Reading GPS...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange(
          setSceneSettings(scene, {
            geoLat: Number(pos.coords.latitude.toFixed(6)),
            geoLng: Number(pos.coords.longitude.toFixed(6)),
            geoRadiusMeters: settings.geoRadiusMeters ?? 50,
          }),
        )
        setGpsStatus(`±${Math.round(pos.coords.accuracy)}m`)
      },
      (err) => setGpsStatus(err.message || 'GPS denied'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  useEffect(() => {
    if (project.trackingMode !== 'image' || !scene.targetAssetId) return
    const asset = assets.find((a) => a.id === scene.targetAssetId)
    if (!asset) return

    let ignore = false
    Promise.resolve().then(() => {
      if (!ignore) setAnalyzing(true)
    })
    createAssetUrl(asset.storagePath)
      .then((url) => inspectTargetImageTrackability(url))
      .then((res) => {
        if (!ignore) setReport(res)
      })
      .catch(() => {
        if (!ignore) setReport(null)
      })
      .finally(() => {
        if (!ignore) setAnalyzing(false)
      })

    return () => {
      ignore = true
    }
  }, [project.trackingMode, scene.targetAssetId, assets])

  function downloadSampleQrCard() {
    const canvas = drawQrCardCanvas(
      window.location.origin,
      project.id,
      settings.qrCardFooter?.trim() || project.name,
    )
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `qr-preview-${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
    link.click()
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-3">
      <div className="border-flash flex flex-wrap items-center justify-between gap-4 rounded-2xl p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {project.trackingMode === 'qr' && (
            <>
              <span className="font-mono uppercase tracking-[0.1em] text-[#dd8bf6]">QR Card studio</span>
              <input
                type="text"
                key={settings.qrCardFooter ?? ''}
                defaultValue={settings.qrCardFooter ?? ''}
                maxLength={40}
                placeholder={`Card label (${project.name.slice(0, 20)})`}
                aria-label="QR card footer label"
                onBlur={(event) =>
                  onChange(setSceneSettings(scene, { qrCardFooter: event.target.value.trim() || undefined }))
                }
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              />
              <select
                aria-label="QR card anchor orientation"
                value={settings.qrAnchorOrientation ?? 'flat'}
                onChange={(event) =>
                  onChange(
                    setSceneSettings(scene, { qrAnchorOrientation: event.target.value as AnchorOrientation }),
                  )
                }
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              >
                <option value="flat">Flat table marker</option>
                <option value="upright">Upright wall/poster card</option>
              </select>
              <Button variant="outline" className="px-3 py-1 text-xs" onClick={downloadSampleQrCard}>
                Preview QR Card PNG
              </Button>
            </>
          )}

          {project.trackingMode === 'image' && (
            <>
              <label htmlFor="target-image-select" className="font-mono uppercase tracking-[0.1em] text-[#dd8bf6]">
                Photo target:
              </label>
              <select
                id="target-image-select"
                value={scene.targetAssetId ?? ''}
                onChange={(event) => {
                  const nextId = event.target.value || undefined
                  if (!nextId) setReport(null)
                  onChange(setTargetAssetId(scene, nextId))
                }}
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-3 py-1 text-xs text-white"
              >
                <option value="">Choose uploaded image...</option>
                {imageAssets.map((img) => (
                  <option key={img.id} value={img.id}>{img.originalName}</option>
                ))}
              </select>
              <select
                aria-label="Photo target orientation"
                value={settings.imageAnchorOrientation ?? 'flat'}
                onChange={(event) =>
                  onChange(
                    setSceneSettings(scene, { imageAnchorOrientation: event.target.value as AnchorOrientation }),
                  )
                }
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              >
                <option value="flat">Flat on table</option>
                <option value="upright">Upright poster</option>
              </select>
              {analyzing && <span className="text-[#dd8bf6]">Checking detail...</span>}
              {!analyzing && scene.targetAssetId && report && (
                <span className="flex items-center gap-2">
                  <StatusBadge tone={scoreTones[report.rating]} label={`Tracking ${report.rating} (${report.score})`} />
                  <span className="text-[#b2b0b7]">{report.summary}</span>
                </span>
              )}
              {scene.targetAssetId && videoAssets.length > 0 && (
                <select
                  aria-label="Pair live-photo video overlay"
                  defaultValue=""
                  onChange={(event) => {
                    const video = videoAssets.find((v) => v.id === event.target.value)
                    if (!video) return
                    const vidId = crypto.randomUUID()
                    const next = addVideo(scene, video, vidId)
                    onChange(
                      setTransform(next, vidId, {
                        position: [0, 0.02, 0],
                        rotation: settings.imageAnchorOrientation === 'upright' ? [0, 0, 0] : [-90, 0, 0],
                      }),
                    )
                    event.target.value = ''
                  }}
                  className="rounded-lg border border-[#dd8bf6]/40 bg-[#0d0b12] px-2.5 py-1 text-xs text-[#dd8bf6]"
                >
                  <option value="">+ Pair live-photo video...</option>
                  {videoAssets.map((v) => (
                    <option key={v.id} value={v.id}>{v.originalName}</option>
                  ))}
                </select>
              )}
            </>
          )}

          {project.trackingMode === 'surface' && (
            <>
              <span className="font-mono uppercase tracking-[0.1em] text-[#dd8bf6]">SLAM surface</span>
              <select
                aria-label="SLAM placement mode"
                value={settings.slamPlacement ?? 'floor'}
                onChange={(event) =>
                  onChange(setSceneSettings(scene, { slamPlacement: event.target.value as SlamPlacement }))
                }
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              >
                <option value="floor">Horizontal floor / table</option>
                <option value="wall">Vertical elevation guide</option>
              </select>
              <label className="flex items-center gap-1.5 text-[#f5f4f7]">
                <input
                  type="checkbox"
                  checked={settings.allowViewerScale !== false}
                  onChange={(event) =>
                    onChange(setSceneSettings(scene, { allowViewerScale: event.target.checked }))
                  }
                  className="accent-[#dd8bf6]"
                />
                Allow viewer resize
              </label>
              <label className="flex items-center gap-1.5 text-[#f5f4f7]">
                <input
                  type="checkbox"
                  checked={settings.allowViewerRotate !== false}
                  onChange={(event) =>
                    onChange(setSceneSettings(scene, { allowViewerRotate: event.target.checked }))
                  }
                  className="accent-[#dd8bf6]"
                />
                Allow viewer rotate
              </label>
            </>
          )}

          {project.trackingMode === 'ar360' && (
            <>
              <span className="font-mono uppercase tracking-[0.1em] text-[#dd8bf6]">AR 360° dome</span>
              <select
                aria-label="AR 360 background mode"
                value={settings.ar360BackgroundMode ?? (scene.panoramaAssetId ? 'panorama' : 'camera')}
                onChange={(event) =>
                  onChange(
                    setSceneSettings(scene, { ar360BackgroundMode: event.target.value as Ar360BackgroundMode }),
                  )
                }
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              >
                <option value="camera">Pass-through camera + virtual 360°</option>
                <option value="virtual">Dark virtual sky</option>
                <option value="panorama">Equirectangular 360° image/video dome</option>
              </select>
              <select
                aria-label="360 panorama sky asset"
                value={scene.panoramaAssetId ?? ''}
                onChange={(event) => {
                  const id = event.target.value || undefined
                  let next = setPanoramaAssetId(scene, id)
                  if (id && !settings.ar360BackgroundMode) {
                    next = setSceneSettings(next, { ar360BackgroundMode: 'panorama' })
                  }
                  onChange(next)
                }}
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              >
                <option value="">No 360° sky image/video...</option>
                {panoAssets.map((a) => (
                  <option key={a.id} value={a.id}>{a.originalName} ({a.kind})</option>
                ))}
              </select>
            </>
          )}

          {project.trackingMode === 'face' && (
            <>
              <span className="font-mono uppercase tracking-[0.1em] text-[#dd8bf6]">Face landmark</span>
              <select
                aria-label="Face tracking landmark anchor"
                value={settings.faceLandmark ?? 'nose'}
                onChange={(event) =>
                  onChange(setSceneSettings(scene, { faceLandmark: event.target.value as FaceLandmark }))
                }
                className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              >
                {Object.entries(FACE_LANDMARKS).map(([key, info]) => (
                  <option key={key} value={key}>{info.label}</option>
                ))}
              </select>
              <label className="flex items-center gap-1.5 text-[#f5f4f7]">
                <input
                  type="checkbox"
                  checked={settings.faceOccluder === true}
                  onChange={(event) =>
                    onChange(setSceneSettings(scene, { faceOccluder: event.target.checked }))
                  }
                  className="accent-[#dd8bf6]"
                />
                Face depth occluder
              </label>
              <label className="flex items-center gap-1.5 text-[#f5f4f7]">
                <input
                  type="checkbox"
                  checked={settings.faceMirror !== false}
                  onChange={(event) =>
                    onChange(setSceneSettings(scene, { faceMirror: event.target.checked }))
                  }
                  className="accent-[#dd8bf6]"
                />
                Mirror selfie cam
              </label>
              {selectedObject && isVisualObject(selectedObject) && (
                <Button
                  variant="outline"
                  className="px-3 py-1 text-xs"
                  onClick={() => {
                    const key = settings.faceLandmark ?? 'nose'
                    onChange(setTransform(scene, selectedObject.id, { position: FACE_LANDMARKS[key].previewPos }))
                  }}
                >
                  Snap selected to anchor
                </Button>
              )}
            </>
          )}

          {project.trackingMode === 'geo' && (
            <>
              <span className="font-mono uppercase tracking-[0.1em] text-[#dd8bf6]">GPS landmark</span>
              <input
                type="number"
                step="0.000001"
                min={-90}
                max={90}
                aria-label="Geo latitude"
                key={`lat:${settings.geoLat ?? ''}`}
                defaultValue={settings.geoLat ?? ''}
                placeholder="Latitude (e.g. 28.6129)"
                onBlur={(event) => {
                  const val = event.target.value.trim()
                  if (!val) return
                  const num = Number(val)
                  if (Number.isFinite(num) && num >= -90 && num <= 90) {
                    onChange(setSceneSettings(scene, { geoLat: num }))
                  }
                }}
                className="w-36 rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              />
              <input
                type="number"
                step="0.000001"
                min={-180}
                max={180}
                aria-label="Geo longitude"
                key={`lng:${settings.geoLng ?? ''}`}
                defaultValue={settings.geoLng ?? ''}
                placeholder="Longitude (e.g. 77.2295)"
                onBlur={(event) => {
                  const val = event.target.value.trim()
                  if (!val) return
                  const num = Number(val)
                  if (Number.isFinite(num) && num >= -180 && num <= 180) {
                    onChange(setSceneSettings(scene, { geoLng: num }))
                  }
                }}
                className="w-36 rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
              />
              <label className="flex items-center gap-1.5 text-[#b2b0b7]">
                Radius
                <input
                  type="number"
                  min={5}
                  max={5000}
                  step={5}
                  aria-label="Activation radius in meters"
                  value={settings.geoRadiusMeters ?? 50}
                  onChange={(event) =>
                    onChange(
                      setSceneSettings(scene, {
                        geoRadiusMeters: Math.max(5, Math.min(5000, Number(event.target.value) || 50)),
                      }),
                    )
                  }
                  className="w-16 rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
                />
                m
              </label>
              <Button variant="outline" className="px-3 py-1 text-xs" onClick={useCurrentGps}>
                Use my current GPS
              </Button>
              {gpsStatus && <span className="text-[#dd8bf6]">{gpsStatus}</span>}
            </>
          )}
        </div>

        <label className="flex shrink-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#b2b0b7]">
          <input
            type="checkbox"
            checked={showGuide}
            onChange={(event) => onToggleGuide(event.target.checked)}
            className="accent-[#dd8bf6]"
          />
          Reference guide
        </label>
      </div>
    </div>
  )
}

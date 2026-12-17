import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import type { SceneSettings, VisualObject } from '../editor/sceneSchema'
import { attachTapRaycaster, stepSceneGroupMotion } from '../editor/viewport/sceneMotion'
import type { TapRuntimeHandlers } from '../editor/viewport/sceneMotion'
import { disposeObject3D } from '../editor/viewport/visualLoader'
import { coverBox, explainCameraError, openCamera, placeBox } from './camera'
import { captureArSnapshot } from './capturePhoto'
import type { GeoFix } from './geoMath'
import { averageGeoFixes, offsetMetres } from './geoMath'
import { OrientationLook, askMotionPermission } from './orientation'
import { PhotoCaptureControls } from './PhotoCaptureControls'
import { buildVisualSceneGroup } from './sceneGroup'

const EARTH_AT_RADIUS_DEFAULT = 50
const GPS_WINDOW_MS = 12_000
const GPS_MAX_ACCURACY = 80
const BEACON_DISTANCE = 14

type GeoArPlayerProps = {
  title?: string
  visuals: VisualObject[]
  urls: ReadonlyMap<string, string>
  settings?: SceneSettings
  tapHandlers?: TapRuntimeHandlers
  onArStart?: () => void
  onTargetFound?: () => void
}

function buildFarBeacon(): {
  group: THREE.Group
  arrow: THREE.Mesh
  updateLabel: (text: string) => void
} {
  const group = new THREE.Group()
  const mat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.72 })
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 3.6, 16), mat)
  pillar.position.y = 0.6
  group.add(pillar)

  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 16), new THREE.MeshBasicMaterial({ color: 0xdd8bf6 }))
  arrow.rotation.x = Math.PI / 2
  group.add(arrow)

  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }))
  label.position.set(0, 2.75, 0)
  label.scale.set(4.5, 1.12, 1)
  group.add(label)

  const updateLabel = (text: string) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = 'rgba(13, 11, 18, 0.86)'
    ctx.beginPath()
    ctx.roundRect(12, 18, canvas.width - 24, canvas.height - 36, 28)
    ctx.fill()
    ctx.strokeStyle = '#2dd4bf'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.fillStyle = '#f5f4f7'
    ctx.font = 'bold 42px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, canvas.width / 2, canvas.height / 2)
    texture.needsUpdate = true
  }

  return { group, arrow, updateLabel }
}

export default function GeoArPlayer({
  title,
  visuals,
  urls,
  settings,
  tapHandlers,
  onArStart,
  onTargetFound,
}: GeoArPlayerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const captureRef = useRef<(() => ReturnType<typeof captureArSnapshot>) | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const groundedOffsetRef = useRef<{ east: number; north: number } | null>(null)
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [targetCoord, setTargetCoord] = useState<{ lat: number; lng: number } | null>(() => {
    const url = new URLSearchParams(window.location.search)
    const qlat = Number(url.get('lat'))
    const qlng = Number(url.get('lng'))
    if (url.has('lat') && url.has('lng') && Number.isFinite(qlat) && Number.isFinite(qlng)) {
      return { lat: qlat, lng: qlng }
    }
    if (typeof settings?.geoLat === 'number' && typeof settings?.geoLng === 'number') {
      return { lat: settings.geoLat, lng: settings.geoLng }
    }
    return null
  })
  const [lastFix, setLastFix] = useState<GeoFix | null>(null)
  const [copiedGeoUrl, setCopiedGeoUrl] = useState(false)
  const radius = settings?.geoRadiusMeters ?? EARTH_AT_RADIUS_DEFAULT

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
      cleanupRef.current = null
    }
  }, [])

  async function start() {
    const stage = stageRef.current
    if (!stage) return
    if (!navigator.geolocation) {
      setError('This browser or device does not support GPS geolocation.')
      return
    }
    cleanupRef.current?.()
    cleanupRef.current = null
    groundedOffsetRef.current = null
    setError('')
    setRunning(true)
    setStatus('Getting GPS fix & camera...')

    let cam: Awaited<ReturnType<typeof openCamera>> | null = null
    let renderer: THREE.WebGLRenderer | null = null
    let look: OrientationLook | null = null
    let watchId: number | null = null
    let disposeScene: (() => void) | null = null
    let sceneGroup: THREE.Group | null = null

    const stopAll = () => {
      window.removeEventListener('resize', resize)
      if (watchId !== null) navigator.geolocation.clearWatch(watchId)
      renderer?.setAnimationLoop(null)
      look?.stop()
      cam?.stop()
      if (sceneGroup) disposeObject3D(sceneGroup)
      disposeScene?.()
      renderer?.forceContextLoss()
      renderer?.dispose()
      renderer?.domElement.remove()
      captureRef.current = null
      setRunning(false)
    }

    let resize = () => undefined

    try {
      await askMotionPermission().catch(() => undefined)
      cam = await openCamera('environment')
      cam.video.style.zIndex = '1'
      stage.append(cam.video)

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.style.position = 'absolute'
      renderer.domElement.style.left = '0'
      renderer.domElement.style.top = '0'
      renderer.domElement.style.zIndex = '2'
      stage.append(renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 300)
      camera.position.set(0, 1.6, 0)
      scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3748, settings?.ambientIntensity ?? 1.1))
      const sun = new THREE.DirectionalLight(settings?.keyColor ?? 0xffffff, settings?.keyIntensity ?? 1.6)
      sun.position.set(3, 6, 4)
      scene.add(sun)

      const built = await buildVisualSceneGroup(visuals, urls)
      sceneGroup = built.group
      disposeScene = built.dispose
      built.group.visible = false
      scene.add(built.group)

      const beacon = buildFarBeacon()
      beacon.group.visible = false
      scene.add(beacon.group)
      scene.add(beacon.arrow)
      beacon.arrow.visible = false

      look = new OrientationLook(renderer.domElement, { absolute: true }).start()

      const fixes: GeoFix[] = []
      let currentTarget = targetCoord
      let reachedOnce = false

      const updateGeoPlacement = () => {
        const avg = averageGeoFixes(fixes)
        if (!avg) return
        setLastFix(avg)

        // If no GPS target was pre-set in the editor, anchor at user's starting spot 2m ahead.
        if (!currentTarget) {
          currentTarget = { lat: avg.lat, lng: avg.lng }
          setTargetCoord(currentTarget)
          groundedOffsetRef.current = { east: 0, north: 2 }
        }

        const off = groundedOffsetRef.current
          ? { east: groundedOffsetRef.current.east, north: groundedOffsetRef.current.north, distance: 0, bearingDeg: 0 }
          : offsetMetres(avg, currentTarget)
        const dist = off.distance

        if (dist <= radius) {
          built.group.visible = true
          built.group.position.set(off.east, 0, -off.north)
          beacon.group.visible = false
          beacon.arrow.visible = false
          setStatus(
            groundedOffsetRef.current
              ? `Scene placed nearby (±${Math.round(avg.acc)}m GPS)`
              : `Within ${Math.round(dist)}m of anchor (±${Math.round(avg.acc)}m GPS)`,
          )
          if (!reachedOnce) {
            reachedOnce = true
            onTargetFound?.()
          }
        } else {
          built.group.visible = false
          beacon.group.visible = true
          beacon.arrow.visible = true
          const angle = Math.atan2(off.east, off.north)
          beacon.group.position.set(Math.sin(angle) * BEACON_DISTANCE, 0, -Math.cos(angle) * BEACON_DISTANCE)
          beacon.updateLabel(`${Math.round(dist)} m away`)
          setStatus(`Walk ${Math.round(dist)}m toward beacon (${Math.round(off.bearingDeg)}°)`)
        }
      }

      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const acc = pos.coords.accuracy || 50
          if (acc > GPS_MAX_ACCURACY && fixes.length > 0) return
          const now = Date.now()
          fixes.push({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc, at: now })
          while (fixes.length > 1 && now - (fixes[0]!.at ?? now) > GPS_WINDOW_MS) fixes.shift()
          updateGeoPlacement()
        },
        (err) => setStatus(`GPS waiting: ${err.message}`),
        { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
      )

      resize = () => {
        if (!renderer) return
        const cw = Math.max(stage.clientWidth, 1)
        const ch = Math.max(stage.clientHeight, 1)
        renderer.setSize(cw, ch)
        camera.aspect = cw / ch
        camera.updateProjectionMatrix()
        if (cam) placeBox(cam.video, coverBox(stage, cam.video.videoWidth, cam.video.videoHeight))
      }

      resize()
      window.addEventListener('resize', resize)
      const detachTap = attachTapRaycaster(renderer.domElement, camera, built.group, tapHandlers)

      captureRef.current = () =>
        captureArSnapshot({
          stage,
          renderer: renderer!,
          scene,
          camera,
          video: cam?.video,
          title,
          showWatermark: settings?.hidePlinkmindBranding !== true,
        })

      let lastTick = performance.now()
      const forward = new THREE.Vector3()
      renderer.setAnimationLoop(() => {
        const now = performance.now()
        const delta = Math.min((now - lastTick) / 1000, 0.1)
        lastTick = now
        if (built.group.visible) stepSceneGroupMotion(built.group, now / 1000, delta)
        look?.apply(camera)
        if (beacon.arrow.visible) {
          camera.getWorldDirection(forward)
          beacon.arrow.position.copy(camera.position).addScaledVector(forward, 1.8)
          beacon.arrow.position.y -= 0.42
          beacon.arrow.lookAt(beacon.group.position.x, camera.position.y, beacon.group.position.z)
        }
        renderer?.render(scene, camera)
      })

      cleanupRef.current = () => {
        detachTap()
        stopAll()
      }
      onArStart?.()
    } catch (caught) {
      stopAll()
      setError(explainCameraError(caught))
    }
  }

  function placeHere() {
    groundedOffsetRef.current = { east: 0, north: 2.2 }
    if (lastFix) setTargetCoord({ lat: lastFix.lat, lng: lastFix.lng })
    setStatus('Scene pinned 2m in front of you.')
  }

  function copyGpsUrl() {
    if (!targetCoord) return
    const url = new URL(window.location.href)
    url.searchParams.set('lat', targetCoord.lat.toFixed(6))
    url.searchParams.set('lng', targetCoord.lng.toFixed(6))
    void navigator.clipboard?.writeText(url.toString()).then(
      () => setCopiedGeoUrl(true),
      () => undefined,
    )
  }

  return (
    <div className="space-y-3">
      {!running ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void start()}>Start Geo AR camera</Button>
          {targetCoord ? (
            <span className="font-mono text-xs text-[#2dd4bf]">
              Target GPS: {targetCoord.lat.toFixed(5)}, {targetCoord.lng.toFixed(5)} ({radius}m radius)
            </span>
          ) : (
            <span className="text-xs text-[#b2b0b7]">
              No GPS set yet — starting Geo AR places the scene right in front of you.
            </span>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              cleanupRef.current?.()
              cleanupRef.current = null
            }}
          >
            Stop Geo AR
          </Button>
          <Button variant="outline" onClick={placeHere}>
            Place scene here
          </Button>
          {targetCoord && (
            <Button variant="outline" onClick={copyGpsUrl}>
              {copiedGeoUrl ? 'GPS link copied!' : 'Copy GPS link'}
            </Button>
          )}
          <span role="status" className="text-sm font-medium text-[#f5f4f7]">
            {status}
          </span>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      <div
        ref={stageRef}
        className={`relative w-full overflow-hidden rounded-[1.5rem] bg-black ${running ? 'h-[65vh] min-h-[360px]' : 'hidden'}`}
      />

      {running && <PhotoCaptureControls onCapture={() => captureRef.current?.() ?? Promise.resolve(null)} />}
    </div>
  )
}

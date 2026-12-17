import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Controller } from 'mind-ar/dist/mindar-image.prod.js'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import type { SceneSettings, VisualObject } from '../editor/sceneSchema'
import { attachTapRaycaster, stepSceneGroupMotion } from '../editor/viewport/sceneMotion'
import { disposeObject3D } from '../editor/viewport/visualLoader'
import { coverBox, explainCameraError, openCamera, placeBox } from './camera'
import { captureArSnapshot } from './capturePhoto'
import { compileMindTarget, loadImageElement } from './mindTarget'
import { PhotoCaptureControls } from './PhotoCaptureControls'
import { drawQrCardCanvas } from './qrCard'
import { buildVisualSceneGroup } from './sceneGroup'

const TRACKING = {
  filterMinCF: 0.0001,
  filterBeta: 800,
  warmupTolerance: 3,
  missTolerance: 12,
}

type ImageArPlayerProps = {
  mode: 'image' | 'qr'
  slug: string
  title: string
  targetImageUrl?: string
  experienceUrl: string
  visuals: VisualObject[]
  urls: ReadonlyMap<string, string>
  settings?: SceneSettings
  onPlayAudio?: (audioId?: string) => void
  onGoToScene?: (sceneId: string) => void
  onArStart?: () => void
  onTargetFound?: () => void
}

export default function ImageArPlayer({
  mode,
  slug,
  title,
  targetImageUrl,
  experienceUrl,
  visuals,
  urls,
  settings,
  onPlayAudio,
  onGoToScene,
  onArStart,
  onTargetFound,
}: ImageArPlayerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const captureRef = useRef<(() => ReturnType<typeof captureArSnapshot>) | null>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const contentRef = useRef<THREE.Group | null>(null)
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [scale, setScale] = useState(0.5)
  const [yaw, setYaw] = useState(0)

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
      cleanupRef.current = null
    }
  }, [])

  useEffect(() => {
    const group = contentRef.current
    if (!group) return
    group.scale.setScalar(scale)
    group.rotation.y = THREE.MathUtils.degToRad(yaw)
  }, [scale, yaw])

  async function start() {
    const stage = stageRef.current
    if (!stage) return
    cleanupRef.current?.()
    cleanupRef.current = null
    setError('')
    setRunning(true)
    setStatus(mode === 'qr' ? 'Preparing QR target...' : 'Preparing target image...')

    let cam: Awaited<ReturnType<typeof openCamera>> | null = null
    let controller: Controller | null = null
    let renderer: THREE.WebGLRenderer | null = null
    let disposeScene: (() => void) | null = null

    const stopAll = () => {
      window.removeEventListener('resize', resize)
      renderer?.setAnimationLoop(null)
      controller?.stopProcessVideo()
      cam?.stop()
      if (contentRef.current) disposeObject3D(contentRef.current)
      contentRef.current = null
      disposeScene?.()
      renderer?.forceContextLoss()
      renderer?.dispose()
      renderer?.domElement.remove()
      setRunning(false)
    }

    let resize = () => undefined

    try {
      const cardLabel = settings?.qrCardFooter?.trim() || title
      const targetEl =
        mode === 'qr'
          ? drawQrCardCanvas(experienceUrl, slug, cardLabel)
          : targetImageUrl
            ? await loadImageElement(targetImageUrl)
            : null

      if (!targetEl) {
        throw new Error('No target image was set for this Photo recognition experience.')
      }

      const mindBytes = await compileMindTarget(targetEl, (progress) => {
        setStatus(`Preparing tracker (${Math.round(progress * 100)}%)...`)
      })

      setStatus('Opening camera...')
      cam = await openCamera('environment')
      const video = cam.video

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.style.position = 'absolute'
      renderer.domElement.style.zIndex = '2'
      video.style.zIndex = '1'
      stage.append(video, renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera()
      scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, settings?.ambientIntensity ?? 1.2))
      const sun = new THREE.DirectionalLight(settings?.keyColor ?? 0xffffff, settings?.keyIntensity ?? 1.8)
      sun.position.set(2, 4, 3)
      scene.add(sun)

      const anchor = new THREE.Group()
      anchor.matrixAutoUpdate = false
      anchor.visible = false
      scene.add(anchor)

      const built = await buildVisualSceneGroup(visuals, urls)
      disposeScene = built.dispose
      built.group.scale.setScalar(scale)
      built.group.rotation.y = THREE.MathUtils.degToRad(yaw)
      const anchorOrientation =
        mode === 'qr' ? (settings?.qrAnchorOrientation ?? 'flat') : (settings?.imageAnchorOrientation ?? 'flat')
      built.group.rotation.x = anchorOrientation === 'upright' ? 0 : Math.PI / 2
      contentRef.current = built.group
      anchor.add(built.group)

      let foundOnce = false
      let postMatrix = new THREE.Matrix4()

      controller = new Controller({
        inputWidth: video.videoWidth,
        inputHeight: video.videoHeight,
        maxTrack: 1,
        ...TRACKING,
        onUpdate: (data) => {
          if (data.type !== 'updateMatrix' || data.targetIndex !== 0) return
          if (data.worldMatrix) {
            anchor.matrix.fromArray(data.worldMatrix).multiply(postMatrix)
            anchor.visible = true
            setStatus('Target locked ✓')
            if (!foundOnce) {
              foundOnce = true
              onTargetFound?.()
            }
          } else {
            anchor.visible = false
            setStatus(mode === 'qr' ? 'Point the camera at the AR QR Card...' : 'Point the camera at the target photo...')
          }
        },
      })

      const copyBuf = mindBytes.buffer.slice(mindBytes.byteOffset, mindBytes.byteOffset + mindBytes.byteLength) as ArrayBuffer
      const { dimensions } = controller.addImageTargetsFromBuffer(copyBuf)
      const [w, h] = dimensions[0] ?? [1, 1]
      postMatrix = new THREE.Matrix4().compose(
        new THREE.Vector3(w / 2, w / 2 + (h - w) / 2, 0),
        new THREE.Quaternion(),
        new THREE.Vector3(w, w, w),
      )

      resize = () => {
        if (!cam || !controller || !renderer) return
        const cw = Math.max(stage.clientWidth, 1)
        const ch = Math.max(stage.clientHeight, 1)
        placeBox(cam.video, coverBox(stage, cam.video.videoWidth, cam.video.videoHeight))
        const proj = controller.getProjectionMatrix()
        const inputAspect = controller.inputWidth / controller.inputHeight
        const containerAspect = cw / ch
        const shownHeight = inputAspect > containerAspect ? ch : (cw / controller.inputWidth) * controller.inputHeight
        const fovAdjust = ch / shownHeight
        camera.fov = (2 * Math.atan((1 / proj[5]!) * fovAdjust) * 180) / Math.PI
        camera.near = proj[14]! / (proj[10]! - 1)
        camera.far = proj[14]! / (proj[10]! + 1)
        camera.aspect = containerAspect
        camera.updateProjectionMatrix()
        renderer.domElement.style.left = '0px'
        renderer.domElement.style.top = '0px'
        renderer.setSize(cw, ch)
      }

      resize()
      window.addEventListener('resize', resize)
      controller.dummyRun(video)
      controller.processVideo(video)
      const detachTap = attachTapRaycaster(renderer.domElement, camera, built.group, {
        onPlayAudio,
        onGoToScene,
      })
      captureRef.current = () =>
        captureArSnapshot({
          stage,
          renderer: renderer!,
          scene,
          camera,
          video,
          title,
          showWatermark: settings?.hidePlinkmindBranding !== true,
        })
      let lastTick = performance.now()
      renderer.setAnimationLoop(() => {
        const now = performance.now()
        const delta = Math.min((now - lastTick) / 1000, 0.1)
        lastTick = now
        if (anchor.visible) stepSceneGroupMotion(built.group, now / 1000, delta)
        renderer?.render(scene, camera)
      })
      cleanupRef.current = () => {
        captureRef.current = null
        detachTap()
        stopAll()
      }
      onArStart?.()
      setStatus(mode === 'qr' ? 'Point the camera at the AR QR Card...' : 'Point the camera at the target photo...')
    } catch (caught) {
      stopAll()
      setError(explainCameraError(caught))
    }
  }

  return (
    <div className="space-y-3">
      {!running ? (
        <Button onClick={() => void start()}>
          {mode === 'qr' ? 'Start QR AR camera' : 'Start Photo AR camera'}
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              cleanupRef.current?.()
              cleanupRef.current = null
            }}
          >
            Stop AR
          </Button>
          <span role="status" className="text-sm font-medium">{status}</span>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      <div
        ref={stageRef}
        className={`relative w-full overflow-hidden rounded-card bg-black ${running ? 'h-[65vh] min-h-[360px]' : 'hidden'}`}
      />

      {running && (
        <div className="border-flash grid gap-3 rounded-2xl p-4 sm:grid-cols-2">
          <label className="block text-sm text-[#f5f4f7]">
            Size ({scale.toFixed(2)}x)
            <input
              type="range"
              min={0.1}
              max={2.5}
              step={0.05}
              value={scale}
              onChange={(event) => setScale(Number(event.target.value))}
              className="mt-1.5 w-full accent-[#dd8bf6]"
            />
          </label>
          <label className="block text-sm text-[#f5f4f7]">
            Rotate ({yaw}°)
            <input
              type="range"
              min={-180}
              max={180}
              step={5}
              value={yaw}
              onChange={(event) => setYaw(Number(event.target.value))}
              className="mt-1.5 w-full accent-[#dd8bf6]"
            />
          </label>
        </div>
      )}
      {running && <PhotoCaptureControls onCapture={() => captureRef.current?.() ?? Promise.resolve(null)} />}
    </div>
  )
}

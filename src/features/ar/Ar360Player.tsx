import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import type { VisualObject } from '../editor/sceneSchema'
import { attachTapRaycaster, stepSceneGroupMotion } from '../editor/viewport/sceneMotion'
import { disposeObject3D } from '../editor/viewport/visualLoader'
import { coverBox, explainCameraError, openCamera, placeBox } from './camera'
import { OrientationLook, askMotionPermission } from './orientation'
import { buildVisualSceneGroup } from './sceneGroup'

type Ar360PlayerProps = {
  visuals: VisualObject[]
  urls: ReadonlyMap<string, string>
  onArStart?: () => void
}

export default function Ar360Player({ visuals, urls, onArStart }: Ar360PlayerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
      cleanupRef.current = null
    }
  }, [])

  async function start(withCamera: boolean) {
    const stage = stageRef.current
    if (!stage) return
    cleanupRef.current?.()
    cleanupRef.current = null
    setError('')
    setRunning(true)

    let cam: Awaited<ReturnType<typeof openCamera>> | null = null
    let renderer: THREE.WebGLRenderer | null = null
    let look: OrientationLook | null = null
    let disposeScene: (() => void) | null = null
    let sceneGroup: THREE.Group | null = null

    const stopAll = () => {
      window.removeEventListener('resize', resize)
      renderer?.setAnimationLoop(null)
      look?.stop()
      cam?.stop()
      if (sceneGroup) disposeObject3D(sceneGroup)
      disposeScene?.()
      renderer?.dispose()
      renderer?.domElement.remove()
      setRunning(false)
    }

    let resize = () => undefined

    try {
      await askMotionPermission().catch(() => undefined)
      if (withCamera) {
        cam = await openCamera('environment')
        cam.video.style.zIndex = '1'
        stage.append(cam.video)
      }

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.style.position = 'absolute'
      renderer.domElement.style.left = '0'
      renderer.domElement.style.top = '0'
      renderer.domElement.style.zIndex = '2'
      stage.append(renderer.domElement)

      const scene = new THREE.Scene()
      if (!withCamera) scene.background = new THREE.Color(0x0b1020)
      const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 200)
      camera.position.set(0, 0, 0)
      scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 1.4))
      const sun = new THREE.DirectionalLight(0xffffff, 1.8)
      sun.position.set(2, 4, 3)
      scene.add(sun)

      const built = await buildVisualSceneGroup(visuals, urls)
      disposeScene = built.dispose
      sceneGroup = built.group
      // Place authored scene in front of the viewer (2.5m forward) if everything sits near origin.
      const box = new THREE.Box3().setFromObject(built.group)
      if (!box.isEmpty() && box.getCenter(new THREE.Vector3()).length() < 0.8) {
        built.group.position.z = -2.5
      }
      scene.add(built.group)

      look = new OrientationLook(renderer.domElement).start()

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
      const detachTap = attachTapRaycaster(renderer.domElement, camera, built.group)
      let lastTick = performance.now()
      renderer.setAnimationLoop(() => {
        const now = performance.now()
        const delta = Math.min((now - lastTick) / 1000, 0.1)
        lastTick = now
        stepSceneGroupMotion(built.group, now / 1000, delta)
        look?.apply(camera)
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

  return (
    <div className="space-y-3">
      {!running ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void start(true)}>Start 360° with camera</Button>
          <Button variant="outline" onClick={() => void start(false)}>Virtual 360° (no camera)</Button>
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
            Stop 360°
          </Button>
          <span className="text-sm text-[#b2b0b7]">Turn on the spot (phone) or drag to look around.</span>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      <div
        ref={stageRef}
        className={`relative w-full overflow-hidden rounded-card bg-black ${running ? 'h-[65vh] min-h-[360px]' : 'hidden'}`}
      />
    </div>
  )
}

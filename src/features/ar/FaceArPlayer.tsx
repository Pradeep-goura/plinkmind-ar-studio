import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Controller } from 'mind-ar/dist/mindar-face.prod.js'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import type { VisualObject } from '../editor/sceneSchema'
import { stepSceneGroupMotion } from '../editor/viewport/sceneMotion'
import { disposeObject3D } from '../editor/viewport/visualLoader'
import { coverBox, explainCameraError, openCamera, placeBox } from './camera'
import { buildVisualSceneGroup } from './sceneGroup'

const NOSE_BRIDGE = 168

type FaceArPlayerProps = {
  visuals: VisualObject[]
  urls: ReadonlyMap<string, string>
  onArStart?: () => void
  onTargetFound?: () => void
}

export default function FaceArPlayer({ visuals, urls, onArStart, onTargetFound }: FaceArPlayerProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const cleanupRef = useRef<(() => void) | null>(null)
  const showMeshRef = useRef(false)
  const [running, setRunning] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [showMesh, setShowMesh] = useState(false)

  useEffect(() => {
    showMeshRef.current = showMesh
  }, [showMesh])

  useEffect(() => {
    return () => {
      cleanupRef.current?.()
      cleanupRef.current = null
    }
  }, [])

  async function start() {
    const stage = stageRef.current
    if (!stage) return
    cleanupRef.current?.()
    cleanupRef.current = null
    setError('')
    setRunning(true)
    setStatus('Opening selfie camera...')

    let cam: Awaited<ReturnType<typeof openCamera>> | null = null
    let controller: Controller | null = null
    let renderer: THREE.WebGLRenderer | null = null
    let disposeScene: (() => void) | null = null
    let sceneGroup: THREE.Group | null = null

    const stopAll = () => {
      window.removeEventListener('resize', resize)
      renderer?.setAnimationLoop(null)
      controller?.stopProcessVideo()
      cam?.stop()
      if (sceneGroup) disposeObject3D(sceneGroup)
      disposeScene?.()
      renderer?.dispose()
      renderer?.domElement.remove()
      setRunning(false)
    }

    let resize = () => undefined

    try {
      cam = await openCamera('user')
      const video = cam.video
      video.style.zIndex = '1'
      video.style.transform = 'scaleX(-1)'

      setStatus('Loading face tracker...')
      controller = new Controller({})
      await controller.setup(true)
      controller.onInputResized(video)
      await controller.dummyRun(video)

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.domElement.style.position = 'absolute'
      renderer.domElement.style.zIndex = '2'
      stage.append(video, renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera()
      scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.4))
      const sun = new THREE.DirectionalLight(0xffffff, 1.8)
      sun.position.set(2, 4, 3)
      scene.add(sun)

      const faceAnchor = new THREE.Group()
      faceAnchor.matrixAutoUpdate = false
      faceAnchor.visible = false
      scene.add(faceAnchor)

      const built = await buildVisualSceneGroup(visuals, urls)
      disposeScene = built.dispose
      sceneGroup = built.group
      faceAnchor.add(built.group)

      const faceMesh = new THREE.Mesh(
        controller.createThreeFaceGeometry({
          BufferGeometry: THREE.BufferGeometry,
          BufferAttribute: THREE.BufferAttribute,
        }),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true, transparent: true, opacity: 0.5 }),
      )
      faceMesh.matrixAutoUpdate = false
      faceMesh.visible = false
      scene.add(faceMesh)

      let foundOnce = false
      controller.onUpdate = ({ hasFace, estimateResult }) => {
        faceAnchor.visible = hasFace
        faceMesh.visible = hasFace && showMeshRef.current
        if (!hasFace || !estimateResult) {
          setStatus('Looking for your face...')
          return
        }
        setStatus('Face tracked ✓')
        if (!foundOnce) {
          foundOnce = true
          onTargetFound?.()
        }
        faceAnchor.matrix.set(...(controller!.getLandmarkMatrix(NOSE_BRIDGE) as Parameters<THREE.Matrix4['set']>))
        faceMesh.matrix.set(...(estimateResult.faceMatrix as Parameters<THREE.Matrix4['set']>))
      }

      resize = () => {
        if (!cam || !controller || !renderer) return
        cam.video.width = cam.video.videoWidth
        cam.video.height = cam.video.videoHeight
        controller.onInputResized(cam.video)
        const { fov, aspect, near, far } = controller.getCameraParams()
        camera.fov = fov
        camera.aspect = aspect
        camera.near = near
        camera.far = far
        camera.updateProjectionMatrix()
        renderer.setSize(cam.video.videoWidth, cam.video.videoHeight, false)
        const box = coverBox(stage, cam.video.videoWidth, cam.video.videoHeight)
        placeBox(cam.video, box)
        placeBox(renderer.domElement, box)
      }

      resize()
      window.addEventListener('resize', resize)
      controller.processVideo(video)
      let lastTick = performance.now()
      renderer.setAnimationLoop(() => {
        const now = performance.now()
        const delta = Math.min((now - lastTick) / 1000, 0.1)
        lastTick = now
        if (faceAnchor.visible) stepSceneGroupMotion(built.group, now / 1000, delta)
        renderer?.render(scene, camera)
      })
      cleanupRef.current = stopAll
      onArStart?.()
    } catch (caught) {
      stopAll()
      setError(explainCameraError(caught))
    }
  }

  return (
    <div className="space-y-3">
      {!running ? (
        <Button onClick={() => void start()}>Start Face AR (selfie camera)</Button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              cleanupRef.current?.()
              cleanupRef.current = null
            }}
          >
            Stop Face AR
          </Button>
          <Button variant="outline" onClick={() => setShowMesh(!showMesh)}>
            {showMesh ? 'Hide face mesh' : 'Show face mesh'}
          </Button>
          <span role="status" className="text-sm font-medium">{status}</span>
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

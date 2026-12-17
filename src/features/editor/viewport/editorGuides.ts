import * as THREE from 'three'
import type { TrackingMode } from '../../../types/project'
import { drawQrCardCanvas } from '../../ar/qrCard'
import { FACE_LANDMARKS } from '../sceneSchema'
import type { AnchorOrientation, FaceLandmark, SlamPlacement } from '../sceneSchema'

export type EditorGuideSpec = {
  trackingMode: TrackingMode
  showGuide: boolean
  qrFooter?: string
  qrOrientation?: AnchorOrientation
  imageOrientation?: AnchorOrientation
  targetImageUrl?: string
  panoramaUrl?: string
  panoramaKind?: 'image' | 'video'
  slamPlacement?: SlamPlacement
  faceLandmark?: FaceLandmark
}

function orientPlane(mesh: THREE.Mesh, orientation: AnchorOrientation, width: number, height: number) {
  if (orientation === 'flat') {
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(0, 0.004, 0)
  } else {
    mesh.rotation.x = 0
    mesh.position.set(0, height / 2, -0.02)
  }
  mesh.scale.set(width, height, 1)
}

export async function createPanoramaDome(
  url: string,
  kind: 'image' | 'video',
): Promise<THREE.Mesh> {
  let texture: THREE.Texture
  let cleanup: (() => void) | undefined

  if (kind === 'video') {
    const video = document.createElement('video')
    video.crossOrigin = 'anonymous'
    video.playsInline = true
    video.muted = true
    video.loop = true
    video.preload = 'auto'
    video.src = url
    await new Promise<void>((resolve, reject) => {
      if (video.readyState >= 2) resolve()
      else {
        video.addEventListener('loadeddata', () => resolve(), { once: true })
        video.addEventListener('error', () => reject(new Error('Could not load 360 video')), { once: true })
      }
    })
    void video.play().catch(() => undefined)
    texture = new THREE.VideoTexture(video)
    texture.colorSpace = THREE.SRGBColorSpace
    cleanup = () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  } else {
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    texture = await loader.loadAsync(url)
    texture.colorSpace = THREE.SRGBColorSpace
  }

  const geometry = new THREE.SphereGeometry(42, 48, 32)
  geometry.scale(-1, 1, 1)
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide })
  const dome = new THREE.Mesh(geometry, material)
  if (cleanup) dome.userData.__cleanup = cleanup
  return dome
}

export async function buildEditorGuideGroup(spec: EditorGuideSpec): Promise<THREE.Group | null> {
  if (!spec.showGuide) return null
  const group = new THREE.Group()

  if (spec.trackingMode === 'qr') {
    const canvas = drawQrCardCanvas('https://plinkmind.tech', 'preview-card', spec.qrFooter || 'Plinkmind AR Studio')
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    )
    orientPlane(plane, spec.qrOrientation ?? 'flat', 1, 1.25)
    group.add(plane)
    return group
  }

  if (spec.trackingMode === 'image') {
    const ori = spec.imageOrientation ?? 'flat'
    if (spec.targetImageUrl) {
      const loader = new THREE.TextureLoader()
      loader.setCrossOrigin('anonymous')
      const tex = await loader.loadAsync(spec.targetImageUrl)
      tex.colorSpace = THREE.SRGBColorSpace
      const img = tex.image as { width?: number; height?: number } | undefined
      const aspect = img?.width && img?.height ? img.width / img.height : 1
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
      )
      orientPlane(plane, ori, aspect, 1)
      group.add(plane)
    } else {
      const frame = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: 0xffa539, wireframe: true, transparent: true, opacity: 0.5 }),
      )
      orientPlane(frame, ori, 1.2, 1)
      group.add(frame)
    }
    return group
  }

  if (spec.trackingMode === 'surface') {
    const isWall = spec.slamPlacement === 'wall'
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.5, 48),
      new THREE.MeshBasicMaterial({ color: 0x66caff, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    )
    if (!isWall) {
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.005
    } else {
      ring.position.set(0, 0.8, 0)
    }
    group.add(ring)
    return group
  }

  if (spec.trackingMode === 'geo') {
    const compassRing = new THREE.Mesh(
      new THREE.RingGeometry(2.35, 2.5, 64),
      new THREE.MeshBasicMaterial({ color: 0x58e1d1, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    )
    compassRing.rotation.x = -Math.PI / 2
    compassRing.position.y = 0.006
    group.add(compassRing)

    const markers: Array<[number, number, number, number]> = [
      [0, 0.25, -2.5, 0xe93eea], // N
      [2.5, 0.25, 0, 0x58e1d1],  // E
      [0, 0.25, 2.5, 0x915cff],  // S
      [-2.5, 0.25, 0, 0xffb847], // W
    ]
    for (const [x, y, z, color] of markers) {
      const pin = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.35, 12),
        new THREE.MeshBasicMaterial({ color }),
      )
      pin.position.set(x, y, z)
      group.add(pin)
    }
    return group
  }

  if (spec.trackingMode === 'ar360') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.36, 36),
      new THREE.MeshBasicMaterial({ color: 0xe93eea, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.005
    group.add(ring)

    if (spec.panoramaUrl) {
      const dome = await createPanoramaDome(spec.panoramaUrl, spec.panoramaKind ?? 'image')
      group.add(dome)
    }
    return group
  }

  if (spec.trackingMode === 'face') {
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x915cff, wireframe: true, transparent: true, opacity: 0.35 }),
    )
    head.scale.set(0.88, 1.15, 1)
    head.position.set(0, 0.04, 0)
    group.add(head)

    const key = spec.faceLandmark ?? 'nose'
    const pin = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xe93eea }),
    )
    pin.position.set(...FACE_LANDMARKS[key].previewPos)
    group.add(pin)
    return group
  }

  return null
}

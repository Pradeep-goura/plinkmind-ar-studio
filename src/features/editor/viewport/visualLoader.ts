import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import type { ParticlesObject, ShapeObject, TextObject, VisualObject } from '../sceneSchema'
import { toRadians } from './transformMath'

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((node) => {
    const cleanup = node.userData.__cleanup
    if (typeof cleanup === 'function') (cleanup as () => void)()
    if (node instanceof THREE.Mesh || node instanceof THREE.Points) {
      node.geometry.dispose()
      const materials = Array.isArray(node.material) ? node.material : [node.material]
      for (const material of materials) {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) value.dispose()
        }
        material.dispose()
      }
    }
  })
}

export function applyVisualTransform(group: THREE.Group, object: VisualObject) {
  group.position.set(...object.position)
  const rotation = toRadians(object.rotation)
  group.rotation.set(rotation[0], rotation[1], rotation[2])
  group.scale.set(...object.scale)
  group.userData.visualObject = object
  group.userData.baseY = object.position[1]
  group.userData.baseScale = [...object.scale]
}

function buildShapeMesh(object: ShapeObject): THREE.Mesh {
  let geometry: THREE.BufferGeometry
  switch (object.geometry) {
    case 'sphere':
      geometry = new THREE.SphereGeometry(0.45, 32, 24)
      break
    case 'cylinder':
      geometry = new THREE.CylinderGeometry(0.42, 0.42, 0.9, 32)
      break
    case 'torus':
      geometry = new THREE.TorusGeometry(0.4, 0.14, 20, 48)
      break
    case 'plane':
      geometry = new THREE.PlaneGeometry(1.1, 1.1)
      break
    default:
      geometry = new THREE.BoxGeometry(0.85, 0.85, 0.85)
  }

  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(object.color),
    metalness: object.metalness,
    roughness: object.roughness,
    transparent: object.opacity < 1,
    opacity: object.opacity,
    side: object.geometry === 'plane' ? THREE.DoubleSide : THREE.FrontSide,
  })

  return new THREE.Mesh(geometry, material)
}

function buildParticlesPoints(object: ParticlesObject): THREE.Points {
  const count = Math.max(10, Math.min(600, Math.round(object.count)))
  const positions = new Float32Array(count * 3)
  // Deterministic golden-angle / trig spiral distribution so sparkles look identical everywhere.
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const phi = i * 2.39996323
    const r = object.radius * Math.cbrt(t)
    const y = (Math.sin(i * 1.6180339) * 0.5 + 0.5) * object.radius * 0.85
    positions[i * 3] = Math.cos(phi) * r
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = Math.sin(phi) * r
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.PointsMaterial({
    color: new THREE.Color(object.color),
    size: object.size,
    transparent: true,
    opacity: object.opacity,
    depthWrite: false,
  })
  return new THREE.Points(geometry, material)
}

function buildTextMesh(object: TextObject): THREE.Mesh {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const fontSize = object.fontSize || 48
  const font = `600 ${fontSize * 2}px "Geist", "Segoe UI", system-ui, sans-serif`

  let textWidth = 320
  if (ctx) {
    ctx.font = font
    textWidth = Math.max(240, Math.min(2048, Math.ceil(ctx.measureText(object.content).width + 96)))
  }
  const height = Math.max(128, Math.ceil(fontSize * 3.1))
  canvas.width = textWidth
  canvas.height = height

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (object.backgroundColor) {
      ctx.fillStyle = object.backgroundColor
      ctx.beginPath()
      ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 28)
      ctx.fill()
      ctx.strokeStyle = 'rgba(221,139,246,0.55)'
      ctx.lineWidth = 4
      ctx.stroke()
    }
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = object.color
    ctx.fillText(object.content, canvas.width / 2, canvas.height / 2, canvas.width - 64)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const worldHeight = 0.45
  const aspect = canvas.width / canvas.height
  return new THREE.Mesh(
    new THREE.PlaneGeometry(worldHeight * aspect, worldHeight),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: object.opacity,
      side: THREE.DoubleSide,
    }),
  )
}

export function createSharedVisualLoader() {
  const draco = new DRACOLoader()
  draco.setDecoderPath('/draco/gltf/')
  const loader = new GLTFLoader()
  loader.setDRACOLoader(draco)
  loader.setMeshoptDecoder(MeshoptDecoder)
  const textureLoader = new THREE.TextureLoader()
  textureLoader.setCrossOrigin('anonymous')

  const modelTemplates = new Map<string, Promise<{ scene: THREE.Object3D; animations: THREE.AnimationClip[] }>>()

  async function loadModelInstance(assetId: string, url: string): Promise<THREE.Object3D> {
    let template = modelTemplates.get(assetId)
    if (!template) {
      template = loader.loadAsync(url).then((gltf) => ({ scene: gltf.scene, animations: gltf.animations }))
      modelTemplates.set(assetId, template)
    }
    const loaded = await template
    const clone = SkeletonUtils.clone(loaded.scene)
    if (loaded.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(clone)
      for (const clip of loaded.animations) {
        mixer.clipAction(clip).play()
      }
      clone.userData.__mixer = mixer
      clone.userData.__cleanup = () => {
        mixer.stopAllAction()
        mixer.uncacheRoot(clone)
      }
    }
    return clone
  }

  async function loadImageMesh(url: string, opacity: number): Promise<THREE.Mesh> {
    const texture = await textureLoader.loadAsync(url)
    texture.colorSpace = THREE.SRGBColorSpace
    const img = texture.image as { width?: number; height?: number } | undefined
    const aspect = img?.width && img?.height ? img.width / img.height : 1
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(aspect, 1),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
      }),
    )
    mesh.position.y = 0.5
    return mesh
  }

  async function loadVideoMesh(url: string, opacity: number, loop: boolean): Promise<THREE.Mesh> {
    const video = document.createElement('video')
    video.crossOrigin = 'anonymous'
    video.playsInline = true
    video.muted = true
    video.loop = loop
    video.preload = 'auto'
    video.src = url

    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        video.removeEventListener('error', onError)
        resolve()
      }
      const onError = () => {
        video.removeEventListener('loadeddata', onLoaded)
        reject(new Error('Could not load video'))
      }
      if (video.readyState >= 2) resolve()
      else {
        video.addEventListener('loadeddata', onLoaded, { once: true })
        video.addEventListener('error', onError, { once: true })
      }
    })
    void video.play().catch(() => undefined)

    const texture = new THREE.VideoTexture(video)
    texture.colorSpace = THREE.SRGBColorSpace
    const aspect = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 16 / 9
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(aspect, 1),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
      }),
    )
    mesh.position.y = 0.5
    mesh.userData.__cleanup = () => {
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    return mesh
  }

  async function loadVisualObject(object: VisualObject, url?: string): Promise<THREE.Object3D> {
    if (object.type === 'shape') return buildShapeMesh(object)
    if (object.type === 'text') return buildTextMesh(object)
    if (object.type === 'particles') return buildParticlesPoints(object)
    if (!url) throw new Error(`Missing URL for ${object.name}`)
    if (object.type === 'model') return loadModelInstance(object.assetId, url)
    if (object.type === 'image') return loadImageMesh(url, object.opacity)
    return loadVideoMesh(url, object.opacity, object.loop)
  }

  function dispose() {
    modelTemplates.forEach((promise) => {
      void promise.then((loaded) => disposeObject3D(loaded.scene)).catch(() => undefined)
    })
    modelTemplates.clear()
    draco.dispose()
  }

  return { loadVisualObject, dispose }
}

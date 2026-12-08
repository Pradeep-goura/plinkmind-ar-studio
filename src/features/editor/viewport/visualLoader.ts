import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import type { VisualObject } from '../sceneSchema'
import { toRadians } from './transformMath'

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((node) => {
    const cleanup = node.userData.__cleanup
    if (typeof cleanup === 'function') (cleanup as () => void)()
    if (node instanceof THREE.Mesh) {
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
}

export function createSharedVisualLoader() {
  const draco = new DRACOLoader()
  draco.setDecoderPath('/draco/gltf/')
  const loader = new GLTFLoader()
  loader.setDRACOLoader(draco)
  loader.setMeshoptDecoder(MeshoptDecoder)
  const textureLoader = new THREE.TextureLoader()
  textureLoader.setCrossOrigin('anonymous')

  const modelTemplates = new Map<string, Promise<THREE.Object3D>>()

  async function loadModelInstance(assetId: string, url: string): Promise<THREE.Object3D> {
    let template = modelTemplates.get(assetId)
    if (!template) {
      template = loader.loadAsync(url).then((gltf) => gltf.scene)
      modelTemplates.set(assetId, template)
    }
    return SkeletonUtils.clone(await template)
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

  async function loadVisualObject(
    object: VisualObject,
    url: string,
  ): Promise<THREE.Object3D> {
    if (object.type === 'model') return loadModelInstance(object.assetId, url)
    if (object.type === 'image') return loadImageMesh(url, object.opacity)
    return loadVideoMesh(url, object.opacity, object.loop)
  }

  function dispose() {
    modelTemplates.forEach((promise) => {
      void promise.then(disposeObject3D).catch(() => undefined)
    })
    modelTemplates.clear()
    draco.dispose()
  }

  return { loadVisualObject, dispose }
}

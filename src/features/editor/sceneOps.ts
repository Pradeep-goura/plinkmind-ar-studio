import { DEFAULT_SCENE_SETTINGS, MAX_OBJECTS, isVisualObject } from './sceneSchema'
import type {
  AnimationType,
  AudioObject,
  ImageObject,
  ModelObject,
  Scene,
  SceneObject,
  SceneSettings,
  ShapeGeometry,
  ShapeObject,
  TapAction,
  TextObject,
  VideoObject,
  VisualObject,
} from './sceneSchema'

export type AssetRef = { id: string; originalName: string }

export function createEmptyScene(): Scene {
  return { schemaVersion: 1, objects: [] }
}

function displayName(asset: AssetRef, fallback: string): string {
  const withoutExtension = asset.originalName.replace(/\.[^.]+$/, '').trim()
  return (withoutExtension || fallback).slice(0, 100)
}

export function addModel(scene: Scene, asset: AssetRef, id: string): Scene {
  if (scene.objects.length >= MAX_OBJECTS) return scene
  const object: ModelObject = {
    id,
    type: 'model',
    name: displayName(asset, 'Model'),
    visible: true,
    assetId: asset.id,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  }
  return { ...scene, objects: [...scene.objects, object] }
}

export function addImage(scene: Scene, asset: AssetRef, id: string): Scene {
  if (scene.objects.length >= MAX_OBJECTS) return scene
  const object: ImageObject = {
    id,
    type: 'image',
    name: displayName(asset, 'Image'),
    visible: true,
    assetId: asset.id,
    position: [0, 0.5, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    opacity: 1,
  }
  return { ...scene, objects: [...scene.objects, object] }
}

export function addVideo(scene: Scene, asset: AssetRef, id: string): Scene {
  if (scene.objects.length >= MAX_OBJECTS) return scene
  const object: VideoObject = {
    id,
    type: 'video',
    name: displayName(asset, 'Video'),
    visible: true,
    assetId: asset.id,
    position: [0, 0.5, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    opacity: 1,
    loop: true,
  }
  return { ...scene, objects: [...scene.objects, object] }
}

const shapeLabels: Record<ShapeGeometry, string> = {
  box: 'Box',
  sphere: 'Sphere',
  cylinder: 'Cylinder',
  torus: 'Torus Ring',
  plane: 'Display Plane',
}

export function addShape(
  scene: Scene,
  geometry: ShapeGeometry,
  id: string,
  overrides: Partial<Omit<ShapeObject, 'id' | 'type' | 'geometry'>> = {},
): Scene {
  if (scene.objects.length >= MAX_OBJECTS) return scene
  const object: ShapeObject = {
    id,
    type: 'shape',
    geometry,
    name: overrides.name ?? shapeLabels[geometry],
    visible: overrides.visible ?? true,
    color: overrides.color ?? '#915cff',
    metalness: overrides.metalness ?? 0.35,
    roughness: overrides.roughness ?? 0.35,
    opacity: overrides.opacity ?? 1,
    position: overrides.position ?? [0, 0.35, 0],
    rotation: overrides.rotation ?? [0, 0, 0],
    scale: overrides.scale ?? [1, 1, 1],
    ...overrides,
  }
  return { ...scene, objects: [...scene.objects, object] }
}

export function addText(
  scene: Scene,
  content: string,
  id: string,
  overrides: Partial<Omit<TextObject, 'id' | 'type' | 'content'>> = {},
): Scene {
  if (scene.objects.length >= MAX_OBJECTS) return scene
  const trimmed = content.trim().slice(0, 200) || 'Plinkmind AR'
  const object: TextObject = {
    id,
    type: 'text',
    content: trimmed,
    name: overrides.name ?? trimmed.slice(0, 40),
    visible: overrides.visible ?? true,
    color: overrides.color ?? '#f5f4f7',
    backgroundColor: overrides.backgroundColor,
    fontSize: overrides.fontSize ?? 48,
    opacity: overrides.opacity ?? 1,
    position: overrides.position ?? [0, 1.0, 0],
    rotation: overrides.rotation ?? [0, 0, 0],
    scale: overrides.scale ?? [1, 1, 1],
    ...overrides,
  }
  return { ...scene, objects: [...scene.objects, object] }
}

export function addAudio(scene: Scene, asset: AssetRef, id: string): Scene {
  if (scene.objects.length >= MAX_OBJECTS) return scene
  const object: AudioObject = {
    id,
    type: 'audio',
    name: displayName(asset, 'Audio'),
    visible: true,
    assetId: asset.id,
    volume: 1,
    loop: false,
  }
  return { ...scene, objects: [...scene.objects, object] }
}

export function setTargetAssetId(scene: Scene, targetAssetId: string | undefined): Scene {
  if (!targetAssetId) {
    const rest = { ...scene }
    delete rest.targetAssetId
    return rest
  }
  return { ...scene, targetAssetId }
}

export function setPanoramaAssetId(scene: Scene, panoramaAssetId: string | undefined): Scene {
  if (!panoramaAssetId) {
    const rest = { ...scene }
    delete rest.panoramaAssetId
    return rest
  }
  return { ...scene, panoramaAssetId }
}

export function setSceneSettings(scene: Scene, patch: Partial<SceneSettings>): Scene {
  return {
    ...scene,
    settings: {
      ...DEFAULT_SCENE_SETTINGS,
      ...scene.settings,
      ...patch,
    },
  }
}

export function findObject(scene: Scene, id: string): SceneObject | undefined {
  return scene.objects.find((object) => object.id === id)
}

function mapObject(scene: Scene, id: string, change: (object: SceneObject) => SceneObject): Scene {
  return { ...scene, objects: scene.objects.map((object) => (object.id === id ? change(object) : object)) }
}

export function renameObject(scene: Scene, id: string, name: string): Scene {
  return mapObject(scene, id, (object) => ({ ...object, name }))
}

export function setVisible(scene: Scene, id: string, visible: boolean): Scene {
  return mapObject(scene, id, (object) => ({ ...object, visible }))
}

export function setTransform(
  scene: Scene,
  id: string,
  transform: Partial<Pick<VisualObject, 'position' | 'rotation' | 'scale'>>,
): Scene {
  return mapObject(scene, id, (object) => (isVisualObject(object) ? { ...object, ...transform } : object))
}

export function setMediaSettings(
  scene: Scene,
  id: string,
  settings: { opacity?: number; loop?: boolean },
): Scene {
  return mapObject(scene, id, (object) => {
    if (object.type === 'image' || object.type === 'shape' || object.type === 'text') {
      return settings.opacity !== undefined ? { ...object, opacity: settings.opacity } : object
    }
    if (object.type === 'video') {
      return {
        ...object,
        ...(settings.opacity !== undefined ? { opacity: settings.opacity } : {}),
        ...(settings.loop !== undefined ? { loop: settings.loop } : {}),
      }
    }
    return object
  })
}

export function setShapeSettings(
  scene: Scene,
  id: string,
  settings: Partial<Pick<ShapeObject, 'geometry' | 'color' | 'metalness' | 'roughness' | 'opacity'>>,
): Scene {
  return mapObject(scene, id, (object) => (object.type === 'shape' ? { ...object, ...settings } : object))
}

export function setTextSettings(
  scene: Scene,
  id: string,
  settings: Partial<Pick<TextObject, 'content' | 'color' | 'backgroundColor' | 'fontSize' | 'opacity'>>,
): Scene {
  return mapObject(scene, id, (object) => (object.type === 'text' ? { ...object, ...settings } : object))
}

export function setVisualBehavior(
  scene: Scene,
  id: string,
  behavior: {
    animation?: AnimationType
    animationSpeed?: number
    tapAction?: TapAction
    tapUrl?: string
    tapAudioId?: string
    variantGroup?: string
    variantName?: string
  },
): Scene {
  return mapObject(scene, id, (object) => (isVisualObject(object) ? { ...object, ...behavior } : object))
}

export function setAudioSettings(
  scene: Scene,
  id: string,
  settings: Partial<Pick<AudioObject, 'volume' | 'loop'>>,
): Scene {
  return mapObject(scene, id, (object) => (object.type === 'audio' ? { ...object, ...settings } : object))
}

export function removeObject(scene: Scene, id: string): Scene {
  return { ...scene, objects: scene.objects.filter((object) => object.id !== id) }
}

import {
  DEFAULT_SCENE_SETTINGS,
  MAX_OBJECTS,
  MAX_SUBSCENES,
  MAX_TIMED_ACTIONS,
  isVisualObject,
} from './sceneSchema'
import type {
  AnimationType,
  AudioObject,
  ImageObject,
  ModelObject,
  ParticlesObject,
  Scene,
  SceneObject,
  SceneSettings,
  ShapeGeometry,
  ShapeObject,
  SubScene,
  TapAction,
  TextObject,
  TimedAction,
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
  return withSyncedSubScene({ ...scene, objects: [...scene.objects, object] })
}

export function addParticles(
  scene: Scene,
  id: string,
  overrides: Partial<Omit<ParticlesObject, 'id' | 'type'>> = {},
): Scene {
  if (scene.objects.length >= MAX_OBJECTS) return scene
  const object: ParticlesObject = {
    id,
    type: 'particles',
    name: overrides.name ?? 'Sparkle Aura',
    visible: overrides.visible ?? true,
    color: overrides.color ?? '#dd8bf6',
    count: overrides.count ?? 140,
    radius: overrides.radius ?? 2.2,
    size: overrides.size ?? 0.06,
    opacity: overrides.opacity ?? 0.85,
    position: overrides.position ?? [0, 0.8, 0],
    rotation: overrides.rotation ?? [0, 0, 0],
    scale: overrides.scale ?? [1, 1, 1],
    animation: overrides.animation ?? 'spin-y',
    animationSpeed: overrides.animationSpeed ?? 0.4,
    ...overrides,
  }
  return withSyncedSubScene({ ...scene, objects: [...scene.objects, object] })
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
  return withSyncedSubScene({
    ...scene,
    objects: scene.objects.map((object) => (object.id === id ? change(object) : object)),
  })
}

function withSyncedSubScene(scene: Scene): Scene {
  if (!scene.scenes || scene.scenes.length === 0) return scene
  const idx = Math.min(scene.activeSceneIndex ?? 0, scene.scenes.length - 1)
  const scenes = scene.scenes.map((sub, i) =>
    i === idx ? { ...sub, objects: scene.objects, timedActions: scene.timedActions } : sub,
  )
  return { ...scene, scenes, activeSceneIndex: idx }
}

export function getSubScenes(scene: Scene, fallbackId = '00000000-0000-4000-8000-000000000001'): SubScene[] {
  const synced = withSyncedSubScene(scene)
  if (synced.scenes && synced.scenes.length > 0) return synced.scenes
  return [{ id: fallbackId, name: 'Scene 1', objects: scene.objects, timedActions: scene.timedActions }]
}

export function selectSubScene(scene: Scene, nextIndex: number): Scene {
  const list = getSubScenes(scene)
  const safeIndex = Math.max(0, Math.min(nextIndex, list.length - 1))
  const target = list[safeIndex]!
  return {
    ...scene,
    scenes: list,
    activeSceneIndex: safeIndex,
    objects: target.objects,
    timedActions: target.timedActions,
  }
}

export function addSubScene(scene: Scene, id: string, firstSceneId: string, name?: string): Scene {
  const list = getSubScenes(scene, firstSceneId)
  if (list.length >= MAX_SUBSCENES) return scene
  const added: SubScene = {
    id,
    name: (name?.trim() || `Scene ${list.length + 1}`).slice(0, 60),
    objects: [],
  }
  const scenes = [...list, added]
  return {
    ...scene,
    scenes,
    activeSceneIndex: scenes.length - 1,
    objects: [],
    timedActions: undefined,
  }
}

export function renameSubScene(scene: Scene, index: number, name: string, firstSceneId: string): Scene {
  const trimmed = name.trim().slice(0, 60)
  if (!trimmed) return scene
  const list = getSubScenes(scene, firstSceneId).map((s, i) => (i === index ? { ...s, name: trimmed } : s))
  return { ...scene, scenes: list }
}

export function removeSubScene(scene: Scene, index: number, firstSceneId: string): Scene {
  const list = getSubScenes(scene, firstSceneId)
  if (list.length <= 1) return scene
  const next = list.filter((_, i) => i !== index)
  const nextActive = Math.max(0, Math.min(scene.activeSceneIndex ?? 0, next.length - 1))
  const active = next[nextActive]!
  return {
    ...scene,
    scenes: next,
    activeSceneIndex: nextActive,
    objects: active.objects,
    timedActions: active.timedActions,
  }
}

export function addTimedAction(scene: Scene, action: TimedAction): Scene {
  const existing = scene.timedActions ?? []
  if (existing.length >= MAX_TIMED_ACTIONS) return scene
  return withSyncedSubScene({ ...scene, timedActions: [...existing, action] })
}

export function removeTimedAction(scene: Scene, id: string): Scene {
  const next = (scene.timedActions ?? []).filter((a) => a.id !== id)
  return withSyncedSubScene({ ...scene, timedActions: next.length ? next : undefined })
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
    if (object.type === 'image' || object.type === 'shape' || object.type === 'text' || object.type === 'particles') {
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

export function setParticlesSettings(
  scene: Scene,
  id: string,
  settings: Partial<Pick<ParticlesObject, 'color' | 'count' | 'radius' | 'size' | 'opacity'>>,
): Scene {
  return mapObject(scene, id, (object) => (object.type === 'particles' ? { ...object, ...settings } : object))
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
    tapTargetObjectId?: string
    tapSceneId?: string
    tapPhone?: string
    tapEmail?: string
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
  return withSyncedSubScene({ ...scene, objects: scene.objects.filter((object) => object.id !== id) })
}

import type { AssetKind } from '../../types/asset'
import { isAssetObject, isVisualObject } from '../editor/sceneSchema'
import type { ModelObject, Scene, VisualObject } from '../editor/sceneSchema'

export type AudioItem = { id: string; name: string; url: string; volume: number; loop: boolean }
export type ArModel = { url: string; name: string }

export type ViewData = {
  models: ModelObject[]
  visuals: VisualObject[]
  targetImageUrl?: string
  panoramaUrl?: string
  panoramaKind?: 'image' | 'video'
  missing: Set<string>
  audioItems: AudioItem[]
  arModel: ArModel | null
}

export function buildViewData(
  scene: Scene,
  urls: ReadonlyMap<string, string>,
  failed: ReadonlySet<string>,
  assetKinds?: ReadonlyMap<string, AssetKind>,
): ViewData {
  const models: ModelObject[] = []
  const visuals: VisualObject[] = []
  const audioItems: AudioItem[] = []
  const missing = new Set<string>(failed)
  let arModel: ArModel | null = null

  for (const object of scene.objects) {
    if (isVisualObject(object)) {
      visuals.push(object)
      if (object.type === 'model') models.push(object)

      if (isAssetObject(object)) {
        const url = urls.get(object.assetId)
        if (!url) missing.add(object.assetId)
        else if (object.type === 'model' && object.visible && arModel === null) {
          arModel = { url, name: object.name }
        }
      }
    } else if (object.visible) {
      const url = urls.get(object.assetId)
      if (url) {
        audioItems.push({ id: object.id, name: object.name, url, volume: object.volume, loop: object.loop })
      }
    }
  }

  const targetImageUrl = scene.targetAssetId ? urls.get(scene.targetAssetId) : undefined
  if (scene.targetAssetId && !targetImageUrl) missing.add(scene.targetAssetId)

  const panoramaUrl = scene.panoramaAssetId ? urls.get(scene.panoramaAssetId) : undefined
  if (scene.panoramaAssetId && !panoramaUrl) missing.add(scene.panoramaAssetId)
  const rawPanoKind = scene.panoramaAssetId ? assetKinds?.get(scene.panoramaAssetId) : undefined
  const panoramaKind = rawPanoKind === 'video' ? 'video' : rawPanoKind === 'image' ? 'image' : panoramaUrl ? 'image' : undefined

  return { models, visuals, targetImageUrl, panoramaUrl, panoramaKind, missing, audioItems, arModel }
}

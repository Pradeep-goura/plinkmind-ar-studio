import * as THREE from 'three'
import { isAssetObject } from '../editor/sceneSchema'
import type { VisualObject } from '../editor/sceneSchema'
import { applyVisualTransform, createSharedVisualLoader } from '../editor/viewport/visualLoader'

export async function buildVisualSceneGroup(
  visuals: VisualObject[],
  urls: ReadonlyMap<string, string>,
): Promise<{
  group: THREE.Group
  loaded: number
  failed: number
  dispose: () => void
}> {
  const loader = createSharedVisualLoader()
  const root = new THREE.Group()
  let loaded = 0
  let failed = 0

  await Promise.all(
    visuals
      .filter((item) => item.visible)
      .map(async (item) => {
        const url = isAssetObject(item) ? urls.get(item.assetId) : undefined
        if (isAssetObject(item) && !url) {
          failed += 1
          return
        }
        try {
          const content = await loader.loadVisualObject(item, url)
          const wrapper = new THREE.Group()
          applyVisualTransform(wrapper, item)
          wrapper.add(content)
          root.add(wrapper)
          loaded += 1
        } catch (error) {
          console.error('Could not load visual object for AR', error)
          failed += 1
        }
      }),
  )

  return {
    group: root,
    loaded,
    failed,
    dispose: () => loader.dispose(),
  }
}

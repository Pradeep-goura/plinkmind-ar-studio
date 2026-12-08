import { describe, expect, it } from 'vitest'
import { optimizeGlbTextures } from '../../src/features/assets/glbOptimizer'
import {
  addImage,
  addVideo,
  createEmptyScene,
  setMediaSettings,
  setTargetAssetId,
} from '../../src/features/editor/sceneOps'
import { buildViewData } from '../../src/features/publishing/viewData'

describe('sceneOps media and target operations', () => {
  it('adds image and video objects and updates media settings', () => {
    let scene = createEmptyScene()
    scene = addImage(scene, { id: 'img-1', originalName: 'poster.png' }, 'obj-img')
    scene = addVideo(scene, { id: 'vid-1', originalName: 'demo.mp4' }, 'obj-vid')
    scene = setMediaSettings(scene, 'obj-img', { opacity: 0.6 })
    scene = setMediaSettings(scene, 'obj-vid', { opacity: 0.8, loop: false })
    scene = setTargetAssetId(scene, 'target-1')

    expect(scene.objects).toHaveLength(2)
    expect(scene.objects[0]).toMatchObject({ id: 'obj-img', type: 'image', opacity: 0.6 })
    expect(scene.objects[1]).toMatchObject({ id: 'obj-vid', type: 'video', opacity: 0.8, loop: false })
    expect(scene.targetAssetId).toBe('target-1')

    scene = setTargetAssetId(scene, undefined)
    expect(scene.targetAssetId).toBeUndefined()
  })
})

describe('buildViewData with visuals and targets', () => {
  it('collects image/video visuals and targetImageUrl, flagging missing targets', () => {
    let scene = createEmptyScene()
    scene = addImage(scene, { id: 'img-1', originalName: 'poster.png' }, 'obj-img')
    scene = addVideo(scene, { id: 'vid-1', originalName: 'demo.mp4' }, 'obj-vid')
    scene = setTargetAssetId(scene, 'target-img')

    const withUrls = buildViewData(
      scene,
      new Map([
        ['img-1', 'https://example.com/poster.png'],
        ['vid-1', 'https://example.com/demo.mp4'],
        ['target-img', 'https://example.com/target.png'],
      ]),
      new Set(),
    )
    expect(withUrls.visuals).toHaveLength(2)
    expect(withUrls.models).toHaveLength(0)
    expect(withUrls.targetImageUrl).toBe('https://example.com/target.png')
    expect(withUrls.missing.size).toBe(0)

    const missingTarget = buildViewData(
      scene,
      new Map([
        ['img-1', 'https://example.com/poster.png'],
        ['vid-1', 'https://example.com/demo.mp4'],
      ]),
      new Set(),
    )
    expect(missingTarget.targetImageUrl).toBeUndefined()
    expect(missingTarget.missing.has('target-img')).toBe(true)
  })
})

describe('optimizeGlbTextures', () => {
  it('returns the original blob unchanged when given non-GLB bytes', async () => {
    const input = new Blob(['not a glb'])
    const result = await optimizeGlbTextures(input)
    expect(result.blob).toBe(input)
    expect(result.resizedCount).toBe(0)
  })
})

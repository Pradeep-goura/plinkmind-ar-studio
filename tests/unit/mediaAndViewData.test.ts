import { describe, expect, it } from 'vitest'
import { optimizeGlbTextures } from '../../src/features/assets/glbOptimizer'
import {
  addImage,
  addParticles,
  addShape,
  addSubScene,
  addText,
  addTimedAction,
  addVideo,
  createEmptyScene,
  getSubScenes,
  setMediaSettings,
  setPanoramaAssetId,
  setSceneSettings,
  setShapeSettings,
  setTargetAssetId,
  setVisualBehavior,
} from '../../src/features/editor/sceneOps'
import {
  SCENE_TEMPLATES,
  STARTER_EXAMPLES,
  buildSceneFromTemplate,
  getDefaultTemplateForMode,
} from '../../src/features/editor/sceneTemplates'
import { PROJECT_MODE_OPTIONS } from '../../src/features/projects/trackingModes'
import { buildViewData } from '../../src/features/publishing/viewData'

describe('sceneOps media, shapes, text, behavior, and targets', () => {
  it('adds image, video, shape, and text objects and updates settings cleanly', () => {
    let scene = createEmptyScene()
    scene = addImage(scene, { id: 'img-1', originalName: 'poster.png' }, 'obj-img')
    scene = addVideo(scene, { id: 'vid-1', originalName: 'demo.mp4' }, 'obj-vid')
    scene = addShape(scene, 'torus', 'obj-shape')
    scene = addText(scene, 'Hello WebAR', 'obj-text')
    scene = setMediaSettings(scene, 'obj-img', { opacity: 0.6 })
    scene = setMediaSettings(scene, 'obj-vid', { opacity: 0.8, loop: false })
    scene = setShapeSettings(scene, 'obj-shape', { color: '#e93eea', metalness: 0.9 })
    scene = setVisualBehavior(scene, 'obj-shape', {
      animation: 'spin-y',
      tapAction: 'toggle-spin',
      variantGroup: 'Edition',
      variantName: 'Fuchsia',
    })
    scene = setSceneSettings(scene, { autoRotate: true, loadingTitle: 'Preparing Stage' })
    scene = setTargetAssetId(scene, 'target-1')

    expect(scene.objects).toHaveLength(4)
    expect(scene.objects[0]).toMatchObject({ id: 'obj-img', type: 'image', opacity: 0.6 })
    expect(scene.objects[1]).toMatchObject({ id: 'obj-vid', type: 'video', opacity: 0.8, loop: false })
    expect(scene.objects[2]).toMatchObject({
      id: 'obj-shape',
      type: 'shape',
      color: '#e93eea',
      animation: 'spin-y',
      tapAction: 'toggle-spin',
      variantGroup: 'Edition',
    })
    expect(scene.objects[3]).toMatchObject({ id: 'obj-text', type: 'text', content: 'Hello WebAR' })
    expect(scene.settings).toMatchObject({ autoRotate: true, loadingTitle: 'Preparing Stage' })
    expect(scene.targetAssetId).toBe('target-1')

    scene = setTargetAssetId(scene, undefined)
    scene = setPanoramaAssetId(scene, 'pano-1')
    expect(scene.targetAssetId).toBeUndefined()
    expect(scene.panoramaAssetId).toBe('pano-1')
    scene = setPanoramaAssetId(scene, undefined)
    expect(scene.panoramaAssetId).toBeUndefined()
  })

  it('adds sparkles particles, sub-scenes, timed actions, and mode default examples', () => {
    let scene = createEmptyScene()
    scene = addParticles(scene, 'p-1')
    scene = addTimedAction(scene, { id: 'ta-1', delaySeconds: 3, action: 'hide-object', targetObjectId: 'p-1' })
    expect(scene.objects).toHaveLength(1)
    expect(scene.timedActions).toHaveLength(1)

    scene = addSubScene(scene, 'sub-2', 'sub-1', 'Finale')
    const subs = getSubScenes(scene, 'sub-1')
    expect(subs).toHaveLength(2)
    expect(subs[1]?.name).toBe('Finale')

    expect(STARTER_EXAMPLES).toHaveLength(6)
    for (const option of PROJECT_MODE_OPTIONS) {
      const tplId = getDefaultTemplateForMode(option.id)
      expect(SCENE_TEMPLATES.some((t) => t.id === tplId)).toBe(true)
    }
  })

  it('builds valid scenes from every starter template without missing assets', () => {
    let seq = 0
    for (const template of SCENE_TEMPLATES) {
      const built = buildSceneFromTemplate(template.id, () => {
        seq += 1
        return `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`
      })
      const view = buildViewData(built, new Map(), new Set())
      expect(view.missing.size).toBe(0)
      if (template.id !== 'blank') expect(view.visuals.length).toBeGreaterThan(0)
    }
  })
})

describe('buildViewData with visuals and targets', () => {
  it('collects image/video visuals and targetImageUrl, flagging missing targets', () => {
    let scene = createEmptyScene()
    scene = addImage(scene, { id: 'img-1', originalName: 'poster.png' }, 'obj-img')
    scene = addVideo(scene, { id: 'vid-1', originalName: 'demo.mp4' }, 'obj-vid')
    scene = setTargetAssetId(scene, 'target-img')
    scene = setPanoramaAssetId(scene, 'pano-vid')

    const withUrls = buildViewData(
      scene,
      new Map([
        ['img-1', 'https://example.com/poster.png'],
        ['vid-1', 'https://example.com/demo.mp4'],
        ['target-img', 'https://example.com/target.png'],
        ['pano-vid', 'https://example.com/sky.mp4'],
      ]),
      new Set(),
      new Map([['pano-vid', 'video']]),
    )
    expect(withUrls.visuals).toHaveLength(2)
    expect(withUrls.models).toHaveLength(0)
    expect(withUrls.targetImageUrl).toBe('https://example.com/target.png')
    expect(withUrls.panoramaUrl).toBe('https://example.com/sky.mp4')
    expect(withUrls.panoramaKind).toBe('video')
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

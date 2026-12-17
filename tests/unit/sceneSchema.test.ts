import { describe, expect, it } from 'vitest'
import { MAX_OBJECTS, parseScene } from '../../src/features/editor/sceneSchema'

const id1 = '11111111-1111-4111-8111-111111111111'
const asset1 = '22222222-2222-4222-8222-222222222222'

const model = {
  id: id1,
  type: 'model',
  name: 'Duck',
  visible: true,
  assetId: asset1,
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
}

const audio = { id: id1, type: 'audio', name: 'Music', visible: true, assetId: asset1, volume: 0.5, loop: true }

function sceneWith(objects: unknown[]) {
  return { schemaVersion: 1, objects }
}

describe('parseScene', () => {
  it('accepts an empty scene', () => {
    expect(parseScene(sceneWith([]), 1).ok).toBe(true)
  })

  it('accepts a scene with a model', () => {
    expect(parseScene(sceneWith([model]), 1).ok).toBe(true)
  })

  it('accepts a scene with an audio object', () => {
    expect(parseScene(sceneWith([audio]), 1).ok).toBe(true)
  })

  it('accepts scenes with image, video, and targetAssetId', () => {
    const image = { ...model, id: '22222222-2222-4222-8222-222222222222', type: 'image', name: 'Poster', opacity: 0.9 }
    const video = { ...model, id: '33333333-3333-4333-8333-333333333333', type: 'video', name: 'Clip', opacity: 1 }
    const base = sceneWith([image, video]) as Record<string, unknown>
    expect(parseScene({ ...base, targetAssetId: '11111111-1111-4111-8111-111111111111' }, 1).ok).toBe(true)
  })

  it('accepts shapes, 3D text, animations, tap actions, variants, and lighting settings', () => {
    const shape = {
      id: '44444444-4444-4444-8444-444444444444',
      type: 'shape',
      geometry: 'torus',
      name: 'Halo',
      visible: true,
      color: '#915cff',
      metalness: 0.8,
      roughness: 0.2,
      opacity: 1,
      position: [0, 0.5, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      animation: 'spin-y',
      tapAction: 'toggle-spin',
      variantGroup: 'Edition',
      variantName: 'Violet',
    }
    const text = {
      id: '55555555-5555-4555-8555-555555555555',
      type: 'text',
      name: 'Label',
      visible: true,
      content: 'Plinkmind AR',
      color: '#f5f4f7',
      fontSize: 48,
      opacity: 1,
      position: [0, 1, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    }
    const base = sceneWith([shape, text]) as Record<string, unknown>
    expect(
      parseScene(
        {
          ...base,
          panoramaAssetId: '66666666-6666-4666-8666-666666666666',
          settings: {
            ambientIntensity: 0.9,
            keyIntensity: 1.5,
            keyColor: '#dd8bf6',
            autoRotate: true,
            qrCardFooter: 'Scan Me',
            qrAnchorOrientation: 'upright',
            imageAnchorOrientation: 'flat',
            slamPlacement: 'wall',
            allowViewerScale: true,
            allowViewerRotate: false,
            ar360BackgroundMode: 'panorama',
            faceLandmark: 'forehead',
            faceOccluder: true,
            faceMirror: true,
            brandColor: '#dd8bf6',
            hidePlinkmindBranding: true,
            geoLat: 28.6129,
            geoLng: 77.2295,
            geoRadiusMeters: 60,
          },
        },
        1,
      ).ok,
    ).toBe(true)
  })

  it('accepts particles, sub-scenes, timed actions, and extended tap actions', () => {
    const particles = {
      id: '77777777-7777-4777-8777-777777777777',
      type: 'particles',
      name: 'Sparkle Aura',
      visible: true,
      color: '#dd8bf6',
      count: 140,
      radius: 2.5,
      size: 0.06,
      opacity: 0.85,
      position: [0, 0.8, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      tapAction: 'call-phone',
      tapPhone: '+15550109988',
    }
    expect(
      parseScene(
        {
          schemaVersion: 1,
          objects: [particles],
          activeSceneIndex: 0,
          timedActions: [
            {
              id: '88888888-8888-4888-8888-888888888888',
              delaySeconds: 2.5,
              action: 'show-object',
              targetObjectId: particles.id,
            },
          ],
          scenes: [
            { id: '99999999-9999-4999-8999-999999999999', name: 'Intro', objects: [particles] },
            { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Details', objects: [] },
          ],
        },
        1,
      ).ok,
    ).toBe(true)
  })

  it('rejects an unknown object type', () => {
    expect(parseScene(sceneWith([{ ...model, type: 'unknown_widget' }]), 1).ok).toBe(false)
  })

  it('rejects a scale of zero', () => {
    expect(parseScene(sceneWith([{ ...model, scale: [0, 1, 1] }]), 1).ok).toBe(false)
  })

  it('rejects more than the maximum number of objects', () => {
    const many = Array.from({ length: MAX_OBJECTS + 1 }, (_, index) => ({
      ...model,
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    }))
    expect(parseScene(sceneWith(many), 1).ok).toBe(false)
  })

  it('rejects duplicate object ids', () => {
    expect(parseScene(sceneWith([model, model]), 1).ok).toBe(false)
  })

  it('rejects a scene saved by a newer schema version', () => {
    expect(parseScene(sceneWith([]), 2).ok).toBe(false)
  })

  it('rejects data that is not a scene', () => {
    expect(parseScene({}, 1).ok).toBe(false)
  })
})
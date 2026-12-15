import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { stepGroupAnimation, stepMixers } from '../../src/features/editor/viewport/sceneMotion'

describe('sceneMotion embedded AnimationMixer playback', () => {
  it('updates nested glTF AnimationMixer instances on every frame step', () => {
    const root = new THREE.Group()
    const child = new THREE.Group()
    const update = vi.fn()
    child.userData.__mixer = { update } as unknown as THREE.AnimationMixer
    root.add(child)

    expect(stepMixers(root, 0.016)).toBe(true)
    expect(update).toHaveBeenCalledWith(0.016)

    expect(stepGroupAnimation(root, 1, 0.032)).toBe(true)
    expect(update).toHaveBeenCalledWith(0.032)
  })
})

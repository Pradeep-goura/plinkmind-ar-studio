import { describe, expect, it } from 'vitest'
import { analyzeImageTrackabilityFromPixels } from '../../src/features/editor/trackability'
import { FACE_LANDMARKS } from '../../src/features/editor/sceneSchema'

describe('analyzeImageTrackabilityFromPixels', () => {
  it('scores a flat solid image as weak', () => {
    const w = 32
    const h = 32
    const rgba = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < w * h; i++) {
      rgba[i * 4] = 128
      rgba[i * 4 + 1] = 128
      rgba[i * 4 + 2] = 128
      rgba[i * 4 + 3] = 255
    }
    const report = analyzeImageTrackabilityFromPixels(rgba, w, h, 800, 800)
    expect(report.rating).toBe('weak')
    expect(report.score).toBe(0)
  })

  it('scores a crisp checkerboard image as strong when resolution is >= 240 px', () => {
    const w = 32
    const h = 32
    const rgba = new Uint8ClampedArray(w * h * 4)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v = (x + y) % 2 === 0 ? 255 : 0
        const o = (y * w + x) * 4
        rgba[o] = v
        rgba[o + 1] = v
        rgba[o + 2] = v
        rgba[o + 3] = 255
      }
    }
    const report = analyzeImageTrackabilityFromPixels(rgba, w, h, 1024, 1024)
    expect(report.rating).toBe('strong')
    expect(report.score).toBe(100)
  })

  it('penalizes small images under 240 px', () => {
    const w = 16
    const h = 16
    const rgba = new Uint8ClampedArray(w * h * 4).fill(255)
    const report = analyzeImageTrackabilityFromPixels(rgba, w, h, 120, 120)
    expect(report.rating).toBe('weak')
    expect(report.summary).toContain('120x120')
  })
})

describe('FACE_LANDMARKS', () => {
  it('maps every face anchor to a distinct MediaPipe landmark index and 3D coordinate', () => {
    const indices = Object.values(FACE_LANDMARKS).map((l) => l.index)
    expect(new Set(indices).size).toBe(indices.length)
    expect(FACE_LANDMARKS.nose.index).toBe(168)
    expect(FACE_LANDMARKS.forehead.index).toBe(10)
  })
})

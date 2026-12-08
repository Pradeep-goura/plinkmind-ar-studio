import { describe, expect, it } from 'vitest'
import { PROJECT_MODE_OPTIONS, TRACKING_MODE_LABELS, isTrackingMode } from '../../src/features/projects/trackingModes'

describe('trackingModes', () => {
  it('accepts all five active AR tracking modes and rejects geo or unknown values', () => {
    for (const mode of ['surface', 'qr', 'image', 'ar360', 'face']) {
      expect(isTrackingMode(mode)).toBe(true)
      expect(TRACKING_MODE_LABELS[mode as keyof typeof TRACKING_MODE_LABELS]).toBeTruthy()
    }
    expect(isTrackingMode('geo')).toBe(false)
    expect(isTrackingMode('')).toBe(false)
    expect(isTrackingMode(null)).toBe(false)
  })

  it('exposes six mode options with geo explicitly disabled', () => {
    expect(PROJECT_MODE_OPTIONS).toHaveLength(6)
    const geo = PROJECT_MODE_OPTIONS.find((option) => option.id === 'geo')
    expect(geo?.disabled).toBe(true)
    const enabledIds = PROJECT_MODE_OPTIONS.filter((o) => !o.disabled).map((o) => o.id)
    expect(enabledIds).toEqual(['qr', 'image', 'surface', 'ar360', 'face'])
  })
})

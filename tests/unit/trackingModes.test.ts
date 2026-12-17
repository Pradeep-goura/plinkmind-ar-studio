import { describe, expect, it } from 'vitest'
import { PROJECT_MODE_OPTIONS, TRACKING_MODE_LABELS, isTrackingMode } from '../../src/features/projects/trackingModes'

describe('trackingModes', () => {
  it('accepts all six active AR tracking modes including geo and rejects unknown values', () => {
    for (const mode of ['surface', 'qr', 'image', 'ar360', 'face', 'geo']) {
      expect(isTrackingMode(mode)).toBe(true)
      expect(TRACKING_MODE_LABELS[mode as keyof typeof TRACKING_MODE_LABELS]).toBeTruthy()
    }
    expect(isTrackingMode('vps')).toBe(false)
    expect(isTrackingMode('')).toBe(false)
    expect(isTrackingMode(null)).toBe(false)
  })

  it('exposes six enabled mode options with starter example summaries', () => {
    expect(PROJECT_MODE_OPTIONS).toHaveLength(6)
    const enabledIds = PROJECT_MODE_OPTIONS.filter((o) => !o.disabled).map((o) => o.id)
    expect(enabledIds).toEqual(['qr', 'image', 'geo', 'surface', 'ar360', 'face'])
    for (const opt of PROJECT_MODE_OPTIONS) {
      expect(opt.exampleSummary.length).toBeGreaterThan(10)
    }
  })
})

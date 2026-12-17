import { describe, expect, it } from 'vitest'
import { averageGeoFixes, offsetMetres } from '../../src/features/ar/geoMath'

describe('geoMath', () => {
  it('returns null for empty fixes and weights higher-accuracy fixes more strongly', () => {
    expect(averageGeoFixes([])).toBeNull()
    const avg = averageGeoFixes([
      { lat: 28.6100, lng: 77.2200, acc: 50, at: 1 },
      { lat: 28.6200, lng: 77.2300, acc: 5, at: 2 },
    ])
    expect(avg).not.toBeNull()
    expect(avg!.lat).toBeGreaterThan(28.618)
    expect(avg!.acc).toBe(5)
  })

  it('computes east/north metre offsets and compass bearing accurately', () => {
    const zero = offsetMetres({ lat: 28.6129, lng: 77.2295 }, { lat: 28.6129, lng: 77.2295 })
    expect(zero.distance).toBeCloseTo(0, 4)

    const north = offsetMetres({ lat: 28.6129, lng: 77.2295 }, { lat: 28.6139, lng: 77.2295 })
    expect(north.north).toBeGreaterThan(110)
    expect(north.north).toBeLessThan(113)
    expect(Math.abs(north.east)).toBeLessThan(0.01)
    expect(north.bearingDeg).toBeCloseTo(0, 1)

    const east = offsetMetres({ lat: 0, lng: 0 }, { lat: 0, lng: 0.001 })
    expect(east.east).toBeGreaterThan(110)
    expect(east.bearingDeg).toBeCloseTo(90, 1)
  })
})

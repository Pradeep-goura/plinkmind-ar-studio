const EARTH_RADIUS_M = 6371008.8

export type GeoFix = {
  lat: number
  lng: number
  acc: number
  at?: number
}

/**
 * Inverse-variance weighted GPS smoothing so stationary jitter settles cleanly on phones.
 */
export function averageGeoFixes(fixes: readonly GeoFix[]): GeoFix | null {
  if (fixes.length === 0) return null
  let wSum = 0
  let lat = 0
  let lng = 0
  let bestAcc = Infinity

  for (const fix of fixes) {
    const acc = Math.max(3, fix.acc)
    const weight = 1 / (acc * acc)
    wSum += weight
    lat += fix.lat * weight
    lng += fix.lng * weight
    if (acc < bestAcc) bestAcc = acc
  }
  if (wSum === 0) return null
  return { lat: lat / wSum, lng: lng / wSum, acc: bestAcc }
}

/** Local east/north offset in meters between two GPS coordinates. */
export function offsetMetres(from: { lat: number; lng: number }, to: { lat: number; lng: number }): {
  east: number
  north: number
  distance: number
  bearingDeg: number
} {
  const lat0 = (from.lat * Math.PI) / 180
  const dLat = ((to.lat - from.lat) * Math.PI) / 180
  const dLng = ((to.lng - from.lng) * Math.PI) / 180
  const east = dLng * EARTH_RADIUS_M * Math.cos(lat0)
  const north = dLat * EARTH_RADIUS_M
  const distance = Math.hypot(east, north)
  const bearingDeg = ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360
  return { east, north, distance, bearingDeg }
}

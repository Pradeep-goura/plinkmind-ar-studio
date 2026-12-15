export type TrackabilityReport = {
  score: number
  rating: 'strong' | 'fair' | 'weak'
  width: number
  height: number
  summary: string
}

/**
 * Pure pixel-level contrast & edge-density estimator for target image suitability.
 * MindAR NFT feature extraction needs varied luminance and crisp local edges.
 */
export function analyzeImageTrackabilityFromPixels(
  rgba: Uint8ClampedArray,
  sampleWidth: number,
  sampleHeight: number,
  originalWidth = sampleWidth,
  originalHeight = sampleHeight,
): TrackabilityReport {
  const count = sampleWidth * sampleHeight
  if (count < 4 || rgba.length < count * 4) {
    return {
      score: 0,
      rating: 'weak',
      width: originalWidth,
      height: originalHeight,
      summary: 'Image has too few pixels to analyze.',
    }
  }

  const luma = new Float32Array(count)
  let sum = 0
  for (let i = 0; i < count; i++) {
    const o = i * 4
    const y = 0.299 * rgba[o]! + 0.587 * rgba[o + 1]! + 0.114 * rgba[o + 2]!
    luma[i] = y
    sum += y
  }
  const mean = sum / count

  let varianceSum = 0
  let edgeHits = 0
  let edgeSamples = 0

  for (let row = 0; row < sampleHeight; row++) {
    for (let col = 0; col < sampleWidth; col++) {
      const idx = row * sampleWidth + col
      const diff = luma[idx]! - mean
      varianceSum += diff * diff
      if (col + 1 < sampleWidth && row + 1 < sampleHeight) {
        const gx = Math.abs(luma[idx]! - luma[idx + 1]!)
        const gy = Math.abs(luma[idx]! - luma[idx + sampleWidth]!)
        if (gx + gy > 24) edgeHits += 1
        edgeSamples += 1
      }
    }
  }

  const stdDev = Math.sqrt(varianceSum / count)
  const contrastScore = Math.min(1, stdDev / 52)
  const edgeRatio = edgeSamples > 0 ? edgeHits / edgeSamples : 0
  const edgeScore = Math.min(1, edgeRatio / 0.28)
  const minSide = Math.min(originalWidth, originalHeight)
  const sizePenalty = minSide < 240 ? 0.5 : 1

  const score = Math.round((contrastScore * 45 + edgeScore * 55) * sizePenalty)
  if (minSide < 240) {
    return {
      score,
      rating: 'weak',
      width: originalWidth,
      height: originalHeight,
      summary: `Small resolution (${originalWidth}x${originalHeight} px). Use >= 480 px artwork for crisp locking.`,
    }
  }
  if (score >= 65) {
    return {
      score,
      rating: 'strong',
      width: originalWidth,
      height: originalHeight,
      summary: `Strong visual detail (${score}/100) for fast marker locking.`,
    }
  }
  if (score >= 38) {
    return {
      score,
      rating: 'fair',
      width: originalWidth,
      height: originalHeight,
      summary: `Moderate contrast (${score}/100). Keep framing steady in bright light.`,
    }
  }
  return {
    score,
    rating: 'weak',
    width: originalWidth,
    height: originalHeight,
    summary: `Low contrast or flat areas (${score}/100). Add sharper edges or text.`,
  }
}

export async function inspectTargetImageTrackability(url: string): Promise<TrackabilityReport> {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Could not read target image for analysis'))
    image.src = url
  })

  const maxSide = 160
  const scale = Math.min(maxSide / Math.max(image.naturalWidth, image.naturalHeight, 1), 1)
  const w = Math.max(8, Math.round(image.naturalWidth * scale))
  const h = Math.max(8, Math.round(image.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return {
      score: 50,
      rating: 'fair',
      width: image.naturalWidth,
      height: image.naturalHeight,
      summary: 'Canvas analysis unavailable in this browser.',
    }
  }
  ctx.drawImage(image, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h)
  return analyzeImageTrackabilityFromPixels(data.data, w, h, image.naturalWidth, image.naturalHeight)
}

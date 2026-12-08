import { MAX_RECOMMENDED_TEXTURE_PX, inspectGlbTextures } from './glbTextures'

const GLB_MAGIC = 0x46546c67
const JSON_CHUNK = 0x4e4f534a
const BIN_CHUNK = 0x004e4942

type GltfDoc = {
  buffers?: Array<{ byteLength?: number; [key: string]: unknown }>
  bufferViews?: Array<{ buffer?: number; byteOffset?: number; byteLength?: number; [key: string]: unknown }>
  images?: Array<{ bufferView?: number; mimeType?: string; name?: string; [key: string]: unknown }>
  [key: string]: unknown
}

function pad4(bytes: Uint8Array, fill: number): Uint8Array {
  const rem = bytes.length % 4
  if (rem === 0) return bytes
  const out = new Uint8Array(bytes.length + (4 - rem))
  out.set(bytes)
  out.fill(fill, bytes.length)
  return out
}

async function resizeImageBlob(blob: Blob, maxPx: number, mimeType: string): Promise<Uint8Array | null> {
  if (typeof createImageBitmap !== 'function') return null
  const bitmap = await createImageBitmap(blob)
  try {
    const scale = Math.min(maxPx / bitmap.width, maxPx / bitmap.height, 1)
    if (scale >= 1) return null
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(bitmap, 0, 0, width, height)
    const outType = mimeType === 'image/png' ? 'image/png' : 'image/jpeg'
    const encoded = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outType, 0.88))
    if (!encoded) return null
    return new Uint8Array(await encoded.arrayBuffer())
  } finally {
    bitmap.close()
  }
}

/**
 * Downscale any embedded GLB textures larger than `maxPx` on either side,
 * rebuilding the glTF JSON and BIN chunks cleanly with 4-byte alignment.
 */
export async function optimizeGlbTextures(
  file: Blob,
  maxPx = MAX_RECOMMENDED_TEXTURE_PX,
): Promise<{ blob: Blob; resizedCount: number }> {
  const textures = await inspectGlbTextures(file)
  const oversizedIndices = new Set(
    textures.filter((t) => t.width > maxPx || t.height > maxPx).map((t) => t.index),
  )
  if (oversizedIndices.size === 0) return { blob: file, resizedCount: 0 }

  const raw = new Uint8Array(await file.arrayBuffer())
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  if (raw.length < 28 || view.getUint32(0, true) !== GLB_MAGIC || view.getUint32(4, true) !== 2) {
    return { blob: file, resizedCount: 0 }
  }

  const jsonLen = view.getUint32(12, true)
  if (view.getUint32(16, true) !== JSON_CHUNK || 20 + jsonLen + 8 > raw.length) {
    return { blob: file, resizedCount: 0 }
  }

  const gltf = JSON.parse(new TextDecoder().decode(raw.subarray(20, 20 + jsonLen))) as GltfDoc
  const binHeader = 20 + jsonLen
  const binLen = view.getUint32(binHeader, true)
  if (view.getUint32(binHeader + 4, true) !== BIN_CHUNK || binHeader + 8 + binLen > raw.length) {
    return { blob: file, resizedCount: 0 }
  }
  const binBytes = raw.subarray(binHeader + 8, binHeader + 8 + binLen)
  const views = gltf.bufferViews ?? []
  const images = gltf.images ?? []

  // Map bufferView index -> replacement bytes for oversized images.
  const replacements = new Map<number, { bytes: Uint8Array; mimeType: string }>()
  for (const imgIdx of oversizedIndices) {
    const img = images[imgIdx]
    if (!img || typeof img.bufferView !== 'number') continue
    const bv = views[img.bufferView]
    if (!bv || (bv.buffer ?? 0) !== 0 || typeof bv.byteLength !== 'number') continue
    const offset = bv.byteOffset ?? 0
    const slice = binBytes.subarray(offset, offset + bv.byteLength)
    const mime = img.mimeType ?? 'image/png'
    const resized = await resizeImageBlob(new Blob([slice], { type: mime }), maxPx, mime)
    if (resized) {
      const outMime = mime === 'image/png' ? 'image/png' : 'image/jpeg'
      img.mimeType = outMime
      replacements.set(img.bufferView, { bytes: resized, mimeType: outMime })
    }
  }

  if (replacements.size === 0) return { blob: file, resizedCount: 0 }

  // Rebuild BIN chunk in order so every bufferView keeps 4-byte alignment.
  const parts: Uint8Array[] = []
  let cursor = 0
  for (let i = 0; i < views.length; i++) {
    const bv = views[i]!
    if ((bv.buffer ?? 0) !== 0) continue
    const replaced = replacements.get(i)
    const oldOffset = bv.byteOffset ?? 0
    const oldLen = bv.byteLength ?? 0
    const payload = replaced ? replaced.bytes : binBytes.subarray(oldOffset, oldOffset + oldLen)
    const padded = pad4(payload, 0x00)
    bv.byteOffset = cursor
    bv.byteLength = payload.length
    parts.push(padded)
    cursor += padded.length
  }

  const newBin = new Uint8Array(cursor)
  let writeAt = 0
  for (const part of parts) {
    newBin.set(part, writeAt)
    writeAt += part.length
  }

  if (gltf.buffers?.[0]) gltf.buffers[0].byteLength = newBin.length
  const newJson = pad4(new TextEncoder().encode(JSON.stringify(gltf)), 0x20)
  const totalLen = 12 + 8 + newJson.length + 8 + newBin.length
  const out = new Uint8Array(totalLen)
  const outView = new DataView(out.buffer)
  outView.setUint32(0, GLB_MAGIC, true)
  outView.setUint32(4, 2, true)
  outView.setUint32(8, totalLen, true)
  outView.setUint32(12, newJson.length, true)
  outView.setUint32(16, JSON_CHUNK, true)
  out.set(newJson, 20)
  outView.setUint32(20 + newJson.length, newBin.length, true)
  outView.setUint32(20 + newJson.length + 4, BIN_CHUNK, true)
  out.set(newBin, 20 + newJson.length + 8)

  return { blob: new Blob([out], { type: 'model/gltf-binary' }), resizedCount: replacements.size }
}

import { LARGE_MODEL_WARNING_BYTES, detectFileType, formatBytes } from './fileRules'

export const MAX_RECOMMENDED_TEXTURE_PX = 2048

const GLB_MAGIC = 0x46546c67 // "glTF"
const JSON_CHUNK = 0x4e4f534a // "JSON"
const BIN_CHUNK = 0x004e4942 // "BIN\0"
const MAX_JSON_BYTES = 10 * 1024 * 1024
const MAX_IMAGES_TO_INSPECT = 64
const HEADER_SLICE_BYTES = 64 * 1024

export type GlbTextureInfo = {
  index: number
  name: string | null
  width: number
  height: number
}

function readPngSize(bytes: Uint8Array, view: DataView): { width: number; height: number } | null {
  if (
    bytes.length < 24 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47
  ) {
    return null
  }
  return { width: view.getUint32(16, false), height: view.getUint32(20, false) }
}

function readWebpSize(bytes: Uint8Array, view: DataView): { width: number; height: number } | null {
  if (
    bytes.length < 30 ||
    bytes[0] !== 0x52 ||
    bytes[1] !== 0x49 ||
    bytes[2] !== 0x46 ||
    bytes[3] !== 0x46 ||
    bytes[8] !== 0x57 ||
    bytes[9] !== 0x45 ||
    bytes[10] !== 0x42 ||
    bytes[11] !== 0x50
  ) {
    return null
  }
  const tag = String.fromCharCode(bytes[12]!, bytes[13]!, bytes[14]!, bytes[15]!)
  if (tag === 'VP8X') {
    const width = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16))
    const height = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16))
    return { width, height }
  }
  if (tag === 'VP8 ' && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
    return {
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    }
  }
  if (tag === 'VP8L' && bytes[20] === 0x2f) {
    const bits = view.getUint32(21, true)
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    }
  }
  return null
}

function isJpegSofMarker(marker: number): boolean {
  return (
    marker >= 0xc0 &&
    marker <= 0xcf &&
    marker !== 0xc4 &&
    marker !== 0xc8 &&
    marker !== 0xcc
  )
}

function readJpegSize(bytes: Uint8Array, view: DataView): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  let i = 2
  while (i + 1 < bytes.length) {
    if (bytes[i] !== 0xff) return null
    while (i < bytes.length && bytes[i] === 0xff) i++
    if (i >= bytes.length) return null
    const marker = bytes[i++]!
    if (marker === 0xd9 || marker === 0xda) return null
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue
    if (i + 1 >= bytes.length) return null
    const segLen = view.getUint16(i, false)
    if (segLen < 2) return null
    if (isJpegSofMarker(marker)) {
      if (i + 7 > bytes.length) return null
      return {
        height: view.getUint16(i + 3, false),
        width: view.getUint16(i + 5, false),
      }
    }
    i += segLen
  }
  return null
}

function readImageSize(buffer: ArrayBuffer): { width: number; height: number } | null {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  return readPngSize(bytes, view) ?? readJpegSize(bytes, view) ?? readWebpSize(bytes, view)
}

/**
 * Inspect embedded GLB texture dimensions from the glTF JSON chunk and BIN
 * image headers without loading the full binary payload into memory.
 */
export async function inspectGlbTextures(file: Blob): Promise<GlbTextureInfo[]> {
  if (file.size < 20) return []
  const headBuf = await file.slice(0, 20).arrayBuffer()
  const head = new DataView(headBuf)
  if (head.getUint32(0, true) !== GLB_MAGIC || head.getUint32(4, true) !== 2) return []

  const jsonLen = head.getUint32(12, true)
  if (head.getUint32(16, true) !== JSON_CHUNK || jsonLen === 0 || jsonLen > MAX_JSON_BYTES) return []
  if (20 + jsonLen + 8 > file.size) return []

  const jsonText = new TextDecoder().decode(await file.slice(20, 20 + jsonLen).arrayBuffer())
  let gltf: {
    images?: Array<{ bufferView?: number; name?: string }>
    bufferViews?: Array<{ buffer?: number; byteOffset?: number; byteLength?: number }>
  }
  try {
    gltf = JSON.parse(jsonText) as typeof gltf
  } catch {
    return []
  }

  const images = gltf.images
  const views = gltf.bufferViews
  if (!Array.isArray(images) || !Array.isArray(views) || images.length === 0) return []

  const binHeaderOffset = 20 + jsonLen
  const binHead = new DataView(await file.slice(binHeaderOffset, binHeaderOffset + 8).arrayBuffer())
  if (binHead.getUint32(4, true) !== BIN_CHUNK) return []
  const binDataOffset = binHeaderOffset + 8

  const results: GlbTextureInfo[] = []
  for (let index = 0; index < Math.min(images.length, MAX_IMAGES_TO_INSPECT); index++) {
    const img = images[index]
    if (!img || typeof img.bufferView !== 'number') continue
    const bv = views[img.bufferView]
    if (!bv || (bv.buffer ?? 0) !== 0 || typeof bv.byteLength !== 'number' || bv.byteLength <= 0) continue

    const start = binDataOffset + (bv.byteOffset ?? 0)
    if (start < binDataOffset || start >= file.size) continue
    const sliceLen = Math.min(bv.byteLength, HEADER_SLICE_BYTES, file.size - start)
    const size = readImageSize(await file.slice(start, start + sliceLen).arrayBuffer())
    if (size && size.width > 0 && size.height > 0) {
      results.push({
        index,
        name: typeof img.name === 'string' && img.name.trim() ? img.name.trim() : null,
        width: size.width,
        height: size.height,
      })
    }
  }
  return results
}

export async function getUploadWarnings(file: Blob): Promise<string[]> {
  const warnings: string[] = []
  const detected = await detectFileType(file)
  if (!detected) return warnings

  if (detected.kind === 'model') {
    if (file.size > LARGE_MODEL_WARNING_BYTES) {
      warnings.push(
        `This model is ${formatBytes(file.size)}. Large models can load slowly on phones. Consider compressing it.`,
      )
    }
    const textures = await inspectGlbTextures(file)
    const oversized = textures.filter(
      (tex) => tex.width > MAX_RECOMMENDED_TEXTURE_PX || tex.height > MAX_RECOMMENDED_TEXTURE_PX,
    )
    if (oversized.length > 0) {
      const largest = oversized.reduce((max, tex) =>
        tex.width * tex.height > max.width * max.height ? tex : max,
      )
      warnings.push(
        `This GLB has ${oversized.length} texture(s) larger than ${MAX_RECOMMENDED_TEXTURE_PX} px (largest: ${largest.width}x${largest.height}). Textures over 2048 px can crash iPhone tabs — resize them before publishing.`,
      )
    }
  } else if (detected.mimeType === 'audio/ogg') {
    warnings.push('OGG audio often fails on iPhone Safari. Use MP3 for best phone support.')
  }

  return warnings
}

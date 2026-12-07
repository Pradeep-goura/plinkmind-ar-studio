import { describe, expect, it } from 'vitest'
import { getUploadWarnings, inspectGlbTextures } from '../../src/features/assets/glbTextures'

function pad4(bytes: Uint8Array, padByte: number): Uint8Array {
  const rem = bytes.length % 4
  if (rem === 0) return bytes
  const out = new Uint8Array(bytes.length + (4 - rem))
  out.set(bytes)
  out.fill(padByte, bytes.length)
  return out
}

function buildGlb(images: Array<{ bytes: Uint8Array; name?: string }>): Blob {
  let binOffset = 0
  const bufferViews: Array<{ buffer: number; byteOffset: number; byteLength: number }> = []
  const gltfImages: Array<{ bufferView: number; name?: string }> = []
  for (let i = 0; i < images.length; i++) {
    const img = images[i]!
    bufferViews.push({ buffer: 0, byteOffset: binOffset, byteLength: img.bytes.length })
    gltfImages.push({ bufferView: i, ...(img.name ? { name: img.name } : {}) })
    binOffset += img.bytes.length
  }

  const jsonBytes = pad4(
    new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' }, bufferViews, images: gltfImages })),
    0x20,
  )
  const binRaw = new Uint8Array(binOffset)
  let cursor = 0
  for (const img of images) {
    binRaw.set(img.bytes, cursor)
    cursor += img.bytes.length
  }
  const binBytes = pad4(binRaw, 0x00)

  const totalLen = 12 + 8 + jsonBytes.length + 8 + binBytes.length
  const glb = new Uint8Array(totalLen)
  const view = new DataView(glb.buffer)

  view.setUint32(0, 0x46546c67, true) // glTF
  view.setUint32(4, 2, true)
  view.setUint32(8, totalLen, true)

  view.setUint32(12, jsonBytes.length, true)
  view.setUint32(16, 0x4e4f534a, true) // JSON
  glb.set(jsonBytes, 20)

  const binStart = 20 + jsonBytes.length
  view.setUint32(binStart, binBytes.length, true)
  view.setUint32(binStart + 4, 0x004e4942, true) // BIN\0
  glb.set(binBytes, binStart + 8)

  return new Blob([glb])
}

function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(24)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
  bytes.set([0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52], 8) // IHDR
  const view = new DataView(bytes.buffer)
  view.setUint32(16, width, false)
  view.setUint32(20, height, false)
  return bytes
}

function jpegHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(20)
  const view = new DataView(bytes.buffer)
  // SOI + APP0 (4 bytes) + SOF0 (9 bytes)
  bytes.set([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00], 0)
  bytes.set([0xff, 0xc0, 0x00, 0x0b, 0x08], 8)
  view.setUint16(13, height, false)
  view.setUint16(15, width, false)
  return bytes
}

function webpVp8xHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(30)
  bytes.set([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], 0) // RIFF..WEBP
  bytes.set([0x56, 0x50, 0x38, 0x58], 12) // VP8X
  const w = width - 1
  const h = height - 1
  bytes[24] = w & 0xff
  bytes[25] = (w >> 8) & 0xff
  bytes[26] = (w >> 16) & 0xff
  bytes[27] = h & 0xff
  bytes[28] = (h >> 8) & 0xff
  bytes[29] = (h >> 16) & 0xff
  return bytes
}

describe('inspectGlbTextures', () => {
  it('reads PNG, JPEG and WebP texture sizes from a GLB', async () => {
    const glb = buildGlb([
      { bytes: pngHeader(4096, 4096), name: 'albedo' },
      { bytes: jpegHeader(2048, 1024), name: 'roughness' },
      { bytes: webpVp8xHeader(3000, 2048), name: 'normal' },
    ])

    expect(await inspectGlbTextures(glb)).toEqual([
      { index: 0, name: 'albedo', width: 4096, height: 4096 },
      { index: 1, name: 'roughness', width: 2048, height: 1024 },
      { index: 2, name: 'normal', width: 3000, height: 2048 },
    ])
  })

  it('returns empty array safely for invalid or truncated files', async () => {
    expect(await inspectGlbTextures(new Blob(['not a glb']))).toEqual([])
    expect(await inspectGlbTextures(new Blob([new Uint8Array([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0])]))).toEqual([])
  })
})

describe('getUploadWarnings', () => {
  it('warns when a GLB contains textures over 2048 px', async () => {
    const glb = buildGlb([{ bytes: pngHeader(4096, 4096) }])
    const warnings = await getUploadWarnings(glb)
    expect(warnings.some((w) => w.includes('larger than 2048 px') && w.includes('4096x4096'))).toBe(true)
  })

  it('gives no texture warning when all GLB textures are 2048 px or smaller', async () => {
    const glb = buildGlb([{ bytes: jpegHeader(2048, 2048) }])
    expect(await getUploadWarnings(glb)).toEqual([])
  })

  it('warns that OGG audio often fails on iPhone Safari', async () => {
    const ogg = new Blob([new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0x00])])
    const warnings = await getUploadWarnings(ogg)
    expect(warnings.some((w) => w.includes('OGG') && w.includes('iPhone'))).toBe(true)
  })
})

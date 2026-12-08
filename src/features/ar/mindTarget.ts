import { Compiler } from 'mind-ar/dist/mindar-image.prod.js'

export async function loadImageElement(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Could not load target image'))
    image.src = url
  })
  return image
}

export async function compileMindTarget(
  target: HTMLImageElement | HTMLCanvasElement,
  onProgress?: (progress: number) => void,
): Promise<Uint8Array> {
  const compiler = new Compiler()
  await compiler.compileImageTargets([target], onProgress)
  return compiler.exportData()
}

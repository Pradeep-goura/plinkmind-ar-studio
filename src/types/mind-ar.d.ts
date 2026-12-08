declare module 'mind-ar/dist/mindar-image.prod.js' {
  export type MindImageUpdate = {
    type: string
    targetIndex: number
    worldMatrix?: number[]
  }

  export class Controller {
    inputWidth: number
    inputHeight: number
    constructor(options: {
      inputWidth: number
      inputHeight: number
      maxTrack?: number
      filterMinCF?: number
      filterBeta?: number
      warmupTolerance?: number
      missTolerance?: number
      onUpdate?: (data: MindImageUpdate) => void
    })
    addImageTargetsFromBuffer(buffer: ArrayBuffer): { dimensions: Array<[number, number]> }
    getProjectionMatrix(): number[]
    dummyRun(video: HTMLVideoElement): void
    processVideo(video: HTMLVideoElement): void
    stopProcessVideo(): void
  }

  export class Compiler {
    compileImageTargets(
      images: Array<HTMLImageElement | HTMLCanvasElement>,
      onProgress?: (progress: number) => void,
    ): Promise<unknown>
    exportData(): Uint8Array
  }
}

declare module 'mind-ar/dist/mindar-face.prod.js' {
  export type MindFaceUpdate = {
    hasFace: boolean
    estimateResult?: {
      metricLandmarks: Array<[number, number, number]>
      faceMatrix: number[]
      faceScale: number
    }
  }

  export class Controller {
    onUpdate?: (data: MindFaceUpdate) => void
    constructor(options?: Record<string, unknown>)
    setup(flip: boolean): Promise<void>
    onInputResized(video: HTMLVideoElement): void
    dummyRun(video: HTMLVideoElement): Promise<void>
    processVideo(video: HTMLVideoElement): void
    stopProcessVideo(): void
    getCameraParams(): { fov: number; aspect: number; near: number; far: number }
    getLandmarkMatrix(landmarkIndex: number): number[]
    createThreeFaceGeometry(three: {
      BufferGeometry: unknown
      BufferAttribute: unknown
    }): import('three').BufferGeometry
  }
}

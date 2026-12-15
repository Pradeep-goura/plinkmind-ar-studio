export function isWebGLAvailable(): boolean {
  if (typeof window === 'undefined') return false
  if (!('WebGLRenderingContext' in window) && !('WebGL2RenderingContext' in window)) {
    return false
  }
  try {
    const canvas = document.createElement('canvas')
    const attrs: WebGLContextAttributes = { failIfMajorPerformanceCaveat: false }
    const gl = (canvas.getContext('webgl2', attrs) ||
      canvas.getContext('webgl', attrs) ||
      canvas.getContext('experimental-webgl', attrs)) as WebGLRenderingContext | null
    if (!gl) return false
    // Release the temporary probe context immediately so phones do not exhaust Chrome's context cap.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

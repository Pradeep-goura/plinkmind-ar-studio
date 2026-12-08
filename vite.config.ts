import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

// MindAR's face controller hard-codes a jsdelivr URL for MediaPipe WASM and Google's URL for the face model.
// Point both to our own static public/ files so Face Tracking loads fast and stays CSP-safe.
function localFaceEngine(): Plugin {
  return {
    name: 'local-face-engine',
    enforce: 'pre',
    transform(code, id) {
      if (!id.includes('mind-ar') || !code.includes('tasks-vision@0.10.9/wasm')) return null
      let out = code.replaceAll('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.9/wasm', '/mediapipe/wasm')
      if (fs.existsSync(path.resolve('public/models/face_landmarker.task'))) {
        out = out.replaceAll(
          'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          '/models/face_landmarker.task',
        )
      }
      return { code: out, map: null }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localFaceEngine()],
  optimizeDeps: { exclude: ['mind-ar'] },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
})

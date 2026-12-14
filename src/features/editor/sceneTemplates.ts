import type { TrackingMode } from '../../types/project'
import { addShape, addText, createEmptyScene, setSceneSettings } from './sceneOps'
import type { Scene } from './sceneSchema'

export type SceneTemplateId =
  | 'blank'
  | 'configurator'
  | 'showcase'
  | 'qr_booth'
  | 'face_accessory'
  | 'room_360'

export type SceneTemplate = {
  id: SceneTemplateId
  title: string
  description: string
  recommendedModes: TrackingMode[]
  build: (nextId: () => string) => Scene
}

export const SCENE_TEMPLATES: readonly SceneTemplate[] = [
  {
    id: 'blank',
    title: 'Blank Canvas',
    description: 'Start empty and upload your own 3D GLB, images, or video.',
    recommendedModes: ['surface', 'qr', 'image', 'ar360', 'face'],
    build: () => createEmptyScene(),
  },
  {
    id: 'configurator',
    title: '3D Product Configurator',
    description: 'Interactive pedestal + 3 selectable finish variants & spinning ring.',
    recommendedModes: ['surface', 'qr', 'image'],
    build: (nextId) => {
      let s = setSceneSettings(createEmptyScene(), {
        ambientIntensity: 0.95,
        keyIntensity: 1.5,
        keyColor: '#ffffff',
        autoRotate: true,
        loadingTitle: 'Loading 3D Configurator',
      })
      s = addShape(s, 'cylinder', nextId(), {
        name: 'Display Pedestal',
        color: '#121115',
        metalness: 0.7,
        roughness: 0.25,
        position: [0, 0.05, 0],
        scale: [1.1, 0.1, 1.1],
      })
      s = addShape(s, 'torus', nextId(), {
        name: 'Variant: Violet Edition',
        color: '#915cff',
        metalness: 0.85,
        roughness: 0.18,
        position: [0, 0.55, 0],
        scale: [0.55, 0.55, 0.55],
        animation: 'spin-y',
        animationSpeed: 1,
        tapAction: 'toggle-spin',
        variantGroup: 'Edition',
        variantName: 'Violet Chrome',
      })
      s = addShape(s, 'torus', nextId(), {
        name: 'Variant: Amber Edition',
        color: '#ffa539',
        metalness: 0.9,
        roughness: 0.16,
        position: [0, 0.55, 0],
        scale: [0.55, 0.55, 0.55],
        animation: 'spin-y',
        animationSpeed: 1,
        tapAction: 'toggle-spin',
        variantGroup: 'Edition',
        variantName: 'Amber Gold',
        visible: false,
      })
      s = addText(s, 'Tap variant buttons or tap object', nextId(), {
        name: 'Headline Banner',
        color: '#f5f4f7',
        backgroundColor: '#121115',
        position: [0, 1.15, 0],
        scale: [0.9, 0.9, 0.9],
      })
      return s
    },
  },
  {
    id: 'qr_booth',
    title: 'QR & Photo Poster Stage',
    description: 'Floating holographic crest + headline tuned for QR or Photo cards.',
    recommendedModes: ['qr', 'image'],
    build: (nextId) => {
      let s = setSceneSettings(createEmptyScene(), {
        ambientIntensity: 0.9,
        keyIntensity: 1.4,
        keyColor: '#dd8bf6',
        loadingTitle: 'Align camera with marker',
      })
      s = addShape(s, 'torus', nextId(), {
        name: 'Orbital Ring',
        color: '#e93eea',
        metalness: 0.75,
        roughness: 0.2,
        position: [0, 0.35, 0],
        rotation: [65, 0, 0],
        scale: [0.65, 0.65, 0.65],
        animation: 'spin-y',
        animationSpeed: 1.2,
      })
      s = addShape(s, 'sphere', nextId(), {
        name: 'Core Orb',
        color: '#915cff',
        metalness: 0.9,
        roughness: 0.12,
        position: [0, 0.35, 0],
        scale: [0.28, 0.28, 0.28],
        animation: 'float',
        tapAction: 'toggle-spin',
      })
      s = addText(s, 'PLINKMIND AR EXPERIENCE', nextId(), {
        name: 'Title Badge',
        color: '#f5f4f7',
        backgroundColor: '#060508',
        position: [0, 0.85, 0],
        scale: [0.85, 0.85, 0.85],
      })
      return s
    },
  },
  {
    id: 'face_accessory',
    title: 'Face Crest Starter',
    description: 'Lightweight hovering crown/halo starter anchored above face.',
    recommendedModes: ['face'],
    build: (nextId) => {
      let s = createEmptyScene()
      s = addShape(s, 'torus', nextId(), {
        name: 'Cyber Halo',
        color: '#dd8bf6',
        metalness: 0.85,
        roughness: 0.15,
        position: [0, 0.65, -0.05],
        rotation: [82, 0, 0],
        scale: [0.45, 0.45, 0.45],
        animation: 'spin-y',
      })
      s = addText(s, 'SPATIAL CREATOR', nextId(), {
        name: 'Face Tag',
        color: '#ffa539',
        position: [0, 0.95, 0],
        scale: [0.6, 0.6, 0.6],
      })
      return s
    },
  },
  {
    id: 'room_360',
    title: '360° Spatial Showroom',
    description: 'Four cardinal floating shapes + welcome banner surrounding the viewer.',
    recommendedModes: ['ar360'],
    build: (nextId) => {
      let s = createEmptyScene()
      s = addText(s, 'LOOK AROUND · 360° STAGE', nextId(), {
        name: 'Front Sign',
        color: '#f5f4f7',
        backgroundColor: '#121115',
        position: [0, 0.6, -2.5],
        scale: [1.3, 1.3, 1.3],
      })
      s = addShape(s, 'box', nextId(), {
        name: 'East Monolith',
        color: '#915cff',
        position: [2.5, 0.3, 0],
        scale: [0.6, 0.9, 0.6],
        animation: 'float',
      })
      s = addShape(s, 'sphere', nextId(), {
        name: 'West Orb',
        color: '#e93eea',
        position: [-2.5, 0.5, 0],
        scale: [0.65, 0.65, 0.65],
        animation: 'pulse',
      })
      return s
    },
  },
]

export function buildSceneFromTemplate(templateId: SceneTemplateId, nextId: () => string): Scene {
  const found = SCENE_TEMPLATES.find((t) => t.id === templateId) ?? SCENE_TEMPLATES[0]
  return found.build(nextId)
}

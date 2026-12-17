import type { TrackingMode } from '../../types/project'
import {
  addParticles,
  addShape,
  addSubScene,
  addText,
  addTimedAction,
  createEmptyScene,
  selectSubScene,
  setSceneSettings,
} from './sceneOps'
import type { Scene } from './sceneSchema'

export type SceneTemplateId =
  | 'blank'
  | 'configurator'
  | 'qr_booth'
  | 'photo_poster'
  | 'geo_landmark'
  | 'face_accessory'
  | 'room_360'

export type SceneTemplate = {
  id: SceneTemplateId
  title: string
  description: string
  howCreated: string
  howItWorks: string
  recommendedModes: TrackingMode[]
  build: (nextId: () => string) => Scene
}

export const SCENE_TEMPLATES: readonly SceneTemplate[] = [
  {
    id: 'blank',
    title: 'Blank Canvas',
    description: 'Start empty and upload your own 3D GLB, images, or video.',
    howCreated: 'Starts with zero objects so you can import your own assets cleanly.',
    howItWorks: 'Upload files in Asset library, place them on the grid, and publish.',
    recommendedModes: ['surface', 'qr', 'image', 'geo', 'ar360', 'face'],
    build: () => createEmptyScene(),
  },
  {
    id: 'configurator',
    title: 'SLAM 3D Configurator (Example)',
    description: 'Pedestal + 3 finish variants, sparkle aura & tap-to-spin interaction.',
    howCreated:
      'Places a cylinder pedestal plus 3 Torus objects sharing Variant group "Edition" (Violet Chrome, Amber Gold, Cyan).',
    howItWorks:
      'Viewers switch finishes live via swatch pills in 3D, pinch/rotate in WebXR SLAM, or open Quick Look.',
    recommendedModes: ['surface'],
    build: (nextId) => {
      let s = setSceneSettings(createEmptyScene(), {
        ambientIntensity: 0.95,
        keyIntensity: 1.5,
        keyColor: '#ffffff',
        autoRotate: true,
        allowViewerScale: true,
        allowViewerRotate: true,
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
        name: 'Edition: Violet Chrome',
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
        name: 'Edition: Amber Gold',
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
      s = addShape(s, 'torus', nextId(), {
        name: 'Edition: Cyber Teal',
        color: '#58e1d1',
        metalness: 0.85,
        roughness: 0.2,
        position: [0, 0.55, 0],
        scale: [0.55, 0.55, 0.55],
        animation: 'spin-y',
        animationSpeed: 1,
        tapAction: 'toggle-spin',
        variantGroup: 'Edition',
        variantName: 'Cyber Teal',
        visible: false,
      })
      s = addParticles(s, nextId(), {
        name: 'Ambient Sparkles',
        color: '#dd8bf6',
        count: 90,
        radius: 1.4,
        position: [0, 0.2, 0],
      })
      s = addText(s, 'Tap variant pills or ring', nextId(), {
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
    title: 'QR Card Multi-Scene (Example)',
    description: 'Two-scene holographic booth + AR QR card + tap scene switch & link.',
    howCreated:
      'Builds Scene 1 (Orbital Ring + Next Scene badge) linked via tap action "go-to-scene" to Scene 2 (Specs & Website link).',
    howItWorks:
      'Print or preview the AR QR Card; scanning it anchors Scene 1 over the card and tapping the CTA transitions to Scene 2.',
    recommendedModes: ['qr'],
    build: (nextId) => {
      const s1Id = nextId()
      const s2Id = nextId()
      let s = setSceneSettings(createEmptyScene(), {
        ambientIntensity: 0.9,
        keyIntensity: 1.4,
        keyColor: '#dd8bf6',
        qrCardFooter: 'Plinkmind QR Demo',
        qrAnchorOrientation: 'flat',
        loadingTitle: 'Align camera with AR QR Card',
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
        name: 'Interactive Core',
        color: '#915cff',
        metalness: 0.9,
        roughness: 0.12,
        position: [0, 0.35, 0],
        scale: [0.28, 0.28, 0.28],
        animation: 'float',
        tapAction: 'toggle-spin',
      })
      s = addText(s, 'TAP HERE -> SCENE 2', nextId(), {
        name: 'Next Scene Button',
        color: '#f5f4f7',
        backgroundColor: '#121115',
        position: [0, 0.88, 0],
        scale: [0.85, 0.85, 0.85],
        tapAction: 'go-to-scene',
        tapSceneId: s2Id,
      })
      s = addSubScene(s, s2Id, s1Id, 'Scene 2 · Info')
      s = addShape(s, 'box', nextId(), {
        name: 'Showcase Prism',
        color: '#ffa539',
        metalness: 0.7,
        roughness: 0.2,
        position: [0, 0.42, 0],
        scale: [0.45, 0.45, 0.45],
        animation: 'spin-y',
      })
      s = addText(s, 'TAP TO VISIT PLINKMIND.TECH', nextId(), {
        name: 'External Link CTA',
        color: '#f5f4f7',
        backgroundColor: '#060508',
        position: [0, 0.95, 0],
        scale: [0.85, 0.85, 0.85],
        tapAction: 'open-url',
        tapUrl: 'https://plinkmind.tech/',
      })
      s = addText(s, '<- BACK TO SCENE 1', nextId(), {
        name: 'Back Button',
        color: '#dd8bf6',
        position: [0, 0.12, 0.35],
        scale: [0.65, 0.65, 0.65],
        tapAction: 'go-to-scene',
        tapSceneId: s1Id,
      })
      return selectSubScene(s, 0)
    },
  },
  {
    id: 'photo_poster',
    title: 'Photo Target Overlay (Example)',
    description: 'Timed popup badge + glowing crest ready to align over your target picture.',
    howCreated:
      'Places a floating crest + hidden timed CTA badge that automatically reveals 2 seconds after target lock.',
    howItWorks:
      'Pick any high-contrast photo in the top bar (trackability analyzer checks contrast), then point phone camera to lock.',
    recommendedModes: ['image'],
    build: (nextId) => {
      const badgeId = nextId()
      let s = setSceneSettings(createEmptyScene(), {
        ambientIntensity: 0.95,
        keyIntensity: 1.4,
        imageAnchorOrientation: 'flat',
        loadingTitle: 'Preparing Photo Tracker',
      })
      s = addShape(s, 'sphere', nextId(), {
        name: 'Floating Crest',
        color: '#ffa539',
        metalness: 0.8,
        roughness: 0.18,
        position: [0, 0.45, 0],
        scale: [0.35, 0.35, 0.35],
        animation: 'float',
        tapAction: 'toggle-spin',
      })
      s = addParticles(s, nextId(), {
        name: 'Photo Sparkles',
        color: '#ffb847',
        count: 80,
        radius: 1.1,
        position: [0, 0.15, 0],
      })
      s = addText(s, 'PHOTO RECOGNITION READY', badgeId, {
        name: 'Timed Reveal Badge',
        color: '#f5f4f7',
        backgroundColor: '#121115',
        position: [0, 0.9, 0],
        scale: [0.85, 0.85, 0.85],
        visible: false,
      })
      s = addTimedAction(s, {
        id: nextId(),
        delaySeconds: 1.5,
        action: 'show-object',
        targetObjectId: badgeId,
      })
      return s
    },
  },
  {
    id: 'geo_landmark',
    title: 'Geo GPS Compass (Example)',
    description: 'Cardinal N/E/S/W floating landmarks + sparkles pinned around one GPS spot.',
    howCreated:
      'Distributes objects meters North, East, South & West of origin [0,0,0] with a 40 m arrival geofence.',
    howItWorks:
      'Set lat/lng in Studio or tap "Place scene here" outdoors; nearby users see objects by compass, far users see a guiding arrow.',
    recommendedModes: ['geo'],
    build: (nextId) => {
      let s = setSceneSettings(createEmptyScene(), {
        ambientIntensity: 1.1,
        keyIntensity: 1.6,
        geoRadiusMeters: 40,
        loadingTitle: 'Acquiring GPS & compass...',
      })
      s = addShape(s, 'cylinder', nextId(), {
        name: 'North Beacon',
        color: '#e93eea',
        metalness: 0.7,
        roughness: 0.2,
        position: [0, 0.7, -4.5],
        scale: [0.65, 1.5, 0.65],
        animation: 'float',
      })
      s = addShape(s, 'torus', nextId(), {
        name: 'East Crystal Ring',
        color: '#58e1d1',
        metalness: 0.85,
        roughness: 0.15,
        position: [3.5, 0.45, 0],
        scale: [0.65, 0.65, 0.65],
        animation: 'spin-y',
      })
      s = addShape(s, 'box', nextId(), {
        name: 'South Monolith',
        color: '#915cff',
        metalness: 0.75,
        roughness: 0.25,
        position: [0, 0.45, 3.5],
        scale: [0.7, 1.1, 0.7],
        animation: 'pulse',
      })
      s = addText(s, 'WEST · GEO LANDMARK', nextId(), {
        name: 'West Landmark Sign',
        color: '#f5f4f7',
        backgroundColor: '#060508',
        position: [-3.5, 0.7, 0],
        rotation: [0, 90, 0],
        scale: [1.2, 1.2, 1.2],
      })
      s = addParticles(s, nextId(), {
        name: 'Geo Starfield',
        color: '#ffd36b',
        count: 150,
        radius: 4.5,
        position: [0, 0.2, 0],
      })
      return s
    },
  },
  {
    id: 'face_accessory',
    title: 'Face Halo & Occluder (Example)',
    description: 'Cyber halo anchored to Forehead (10) with face depth occlusion enabled.',
    howCreated:
      'Sets Face anchor to Forehead (10), enables Face depth occluder, and positions a hovering torus halo + tag above head.',
    howItWorks:
      'Opens the selfie camera with MediaPipe Face Landmarker so the halo tilts cleanly with your head.',
    recommendedModes: ['face'],
    build: (nextId) => {
      let s = setSceneSettings(createEmptyScene(), {
        faceLandmark: 'forehead',
        faceOccluder: true,
        faceMirror: true,
        loadingTitle: 'Loading Face Tracker...',
      })
      s = addShape(s, 'torus', nextId(), {
        name: 'Cyber Halo',
        color: '#dd8bf6',
        metalness: 0.85,
        roughness: 0.15,
        position: [0, 0.14, -0.08],
        rotation: [82, 0, 0],
        scale: [0.35, 0.35, 0.35],
        animation: 'spin-y',
      })
      s = addParticles(s, nextId(), {
        name: 'Head Aura Sparkles',
        color: '#e93eea',
        count: 60,
        radius: 0.38,
        size: 0.025,
        position: [0, 0.08, -0.05],
      })
      s = addText(s, 'SPATIAL CREATOR', nextId(), {
        name: 'Face Tag',
        color: '#ffa539',
        position: [0, 0.28, -0.04],
        scale: [0.42, 0.42, 0.42],
      })
      return s
    },
  },
  {
    id: 'room_360',
    title: '360° Spatial Showroom (Example)',
    description: 'Cardinal shapes, sparkle field & multi-scene sign surrounding the user.',
    howCreated:
      'Places shapes at front/east/west offsets plus sparkles around origin [0,0,0] for 360° gyroscope viewing.',
    howItWorks:
      'Viewer spins around in camera or virtual sky mode (or inside a 360° equirectangular photo/video dome).',
    recommendedModes: ['ar360'],
    build: (nextId) => {
      let s = setSceneSettings(createEmptyScene(), {
        ar360BackgroundMode: 'camera',
        loadingTitle: 'Opening 360° Stage...',
      })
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
      s = addParticles(s, nextId(), {
        name: '360° Spatial Dust',
        color: '#66caff',
        count: 140,
        radius: 3.2,
        position: [0, 0.1, 0],
      })
      return s
    },
  },
]

const defaultByMode: Record<TrackingMode, SceneTemplateId> = {
  surface: 'configurator',
  qr: 'qr_booth',
  image: 'photo_poster',
  geo: 'geo_landmark',
  ar360: 'room_360',
  face: 'face_accessory',
}

export function getDefaultTemplateForMode(mode: TrackingMode): SceneTemplateId {
  return defaultByMode[mode]
}

export function buildSceneFromTemplate(templateId: SceneTemplateId, nextId: () => string): Scene {
  const found = SCENE_TEMPLATES.find((t) => t.id === templateId) ?? SCENE_TEMPLATES[0]
  return found.build(nextId)
}

export type StarterExampleMeta = {
  name: string
  mode: TrackingMode
  templateId: SceneTemplateId
  howCreated: string
  howItWorks: string
}

export const STARTER_EXAMPLES: readonly StarterExampleMeta[] = [
  {
    name: 'Example · SLAM 3D Configurator',
    mode: 'surface',
    templateId: 'configurator',
    howCreated: 'Pedestal + 3 Edition variant shapes + Sparkles + Auto-rotate lighting.',
    howItWorks: 'Switch finishes live in 3D or place in room via WebXR / Quick Look.',
  },
  {
    name: 'Example · QR Code Multi-Scene',
    mode: 'qr',
    templateId: 'qr_booth',
    howCreated: 'Two scenes linked via Tap Action ("go-to-scene") + External URL + QR Card footer.',
    howItWorks: 'Print/scan the AR QR Card; tap buttons in AR to switch scenes.',
  },
  {
    name: 'Example · Photo Recognition Overlay',
    mode: 'image',
    templateId: 'photo_poster',
    howCreated: 'Floating crest + Sparkles + 1.5s Timed Action revealing a popup badge.',
    howItWorks: 'Pick a high-contrast target photo in Studio bar, then lock with phone camera.',
  },
  {
    name: 'Example · Geo GPS Landmark',
    mode: 'geo',
    templateId: 'geo_landmark',
    howCreated: '4 cardinal objects + 40m radius + Geo Lat/Lng compass positioning.',
    howItWorks: 'Set GPS spot or tap "Place scene here" outdoors; follow beacon/compass.',
  },
  {
    name: 'Example · AR 360° Showroom',
    mode: 'ar360',
    templateId: 'room_360',
    howCreated: '360° cardinal shapes + sparkles around viewer origin (supports optional sky dome).',
    howItWorks: 'Turn around with gyroscope camera pass-through, virtual dark sky, or 360° dome.',
  },
  {
    name: 'Example · Face Tracking Halo',
    mode: 'face',
    templateId: 'face_accessory',
    howCreated: 'Halo + sparkles anchored to Forehead (10) with depth occluder mask enabled.',
    howItWorks: 'Selfie camera anchors accessories to head while hiding objects behind cheeks/brow.',
  },
]

import type { TrackingMode } from '../../types/project'

export type ProjectModeOption = {
  id: TrackingMode
  title: string
  badge: string
  description: string
  exampleSummary: string
  accent: string
  disabled?: boolean
  disabledReason?: string
}

export const PROJECT_MODE_OPTIONS: readonly ProjectModeOption[] = [
  {
    id: 'qr',
    title: 'QR code recognition',
    badge: 'AR',
    description: 'Overlay virtual scenes on the generated QR code',
    exampleSummary: 'Default example: Holographic QR showcase booth with spinning ring & tap action',
    accent: 'from-violet-100 to-indigo-100',
  },
  {
    id: 'image',
    title: 'Photo recognition',
    badge: 'AR',
    description: 'Overlaying virtual scenes on a custom image',
    exampleSummary: 'Default example: Live poster frame + contrast trackability check',
    accent: 'from-amber-100 to-orange-100',
  },
  {
    id: 'geo',
    title: 'Geo Tracking',
    badge: 'GEO',
    description: 'Overlay virtual scenes by GPS coordinates & compass direction',
    exampleSummary: 'Default example: GPS landmark with N/E/S/W compass objects & distance beacon',
    accent: 'from-teal-100 to-emerald-100',
  },
  {
    id: 'surface',
    title: 'SLAM',
    badge: 'AR',
    description: 'Overlay virtual scenes on the surface of the real world',
    exampleSummary: 'Default example: 3D Product Configurator with finish variants on a pedestal',
    accent: 'from-sky-100 to-cyan-100',
  },
  {
    id: 'ar360',
    title: 'AR 360°',
    badge: '360',
    description: 'Creating virtual scenes that appear around the user',
    exampleSummary: 'Default example: 360° Spatial Showroom surrounding the viewer',
    accent: 'from-purple-100 to-fuchsia-100',
  },
  {
    id: 'face',
    title: 'Face Tracking',
    badge: 'AR',
    description: "Overlay virtual scenes on the user's face",
    exampleSummary: 'Default example: Cyber halo crest anchored to forehead/nose with face occluder',
    accent: 'from-indigo-100 to-slate-100',
  },
]

export const TRACKING_MODE_LABELS: Record<TrackingMode, string> = {
  surface: 'SLAM (Surface)',
  qr: 'QR code recognition',
  image: 'Photo recognition',
  geo: 'Geo Tracking (GPS)',
  ar360: 'AR 360°',
  face: 'Face Tracking',
}

export function isTrackingMode(value: unknown): value is TrackingMode {
  return (
    value === 'surface' ||
    value === 'qr' ||
    value === 'image' ||
    value === 'geo' ||
    value === 'ar360' ||
    value === 'face'
  )
}

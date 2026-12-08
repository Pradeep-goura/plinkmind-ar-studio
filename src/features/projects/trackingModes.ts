import type { TrackingMode } from '../../types/project'

export type ProjectModeOption = {
  id: TrackingMode | 'geo'
  title: string
  badge: string
  description: string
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
    accent: 'from-violet-100 to-indigo-100',
  },
  {
    id: 'image',
    title: 'Photo recognition',
    badge: 'AR',
    description: 'Overlaying virtual scenes on a custom image',
    accent: 'from-amber-100 to-orange-100',
  },
  {
    id: 'geo',
    title: 'Geo Tracking',
    badge: 'GEO',
    description: 'Overlay virtual scenes by GPS coordinates',
    accent: 'from-teal-100 to-emerald-100',
    disabled: true,
    disabledReason: 'Unavailable: GPS/compass tracking is currently disabled until real-device fixes land.',
  },
  {
    id: 'surface',
    title: 'SLAM',
    badge: 'AR',
    description: 'Overlay virtual scenes on the surface of the real world',
    accent: 'from-sky-100 to-cyan-100',
  },
  {
    id: 'ar360',
    title: 'AR 360°',
    badge: '360',
    description: 'Creating virtual scenes that appear around the user',
    accent: 'from-purple-100 to-fuchsia-100',
  },
  {
    id: 'face',
    title: 'Face Tracking',
    badge: 'AR',
    description: "Overlay virtual scenes on the user's face",
    accent: 'from-indigo-100 to-slate-100',
  },
]

export const TRACKING_MODE_LABELS: Record<TrackingMode, string> = {
  surface: 'SLAM (Surface)',
  qr: 'QR code recognition',
  image: 'Photo recognition',
  ar360: 'AR 360°',
  face: 'Face Tracking',
}

export function isTrackingMode(value: unknown): value is TrackingMode {
  return value === 'surface' || value === 'qr' || value === 'image' || value === 'ar360' || value === 'face'
}

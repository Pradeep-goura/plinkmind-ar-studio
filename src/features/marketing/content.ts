export const howItWorks = [
  { title: 'Upload models & media', text: 'Add GLB 3D models, images, videos, and audio to your workspace.' },
  { title: 'Edit the scene', text: 'Move, rotate, and scale objects, pick a target photo, and configure audio.' },
  { title: 'Publish', text: 'Publish a snapshot and get a share link, QR code, or trackable AR QR Card.' },
  { title: 'Scan and view', text: 'Open the link on a phone browser with no app required.' },
]

// Potential use cases only. These are not claims about existing customers.
export const useCases = [
  'Education and immersive learning',
  'Healthcare and medical training',
  'Retail and product demonstrations',
  'Real estate and architecture',
  'Horticulture and landscaping',
  'Manufacturing and industrial visualization',
  'Experience marketing',
  'Virtual tours and locations',
]

export type FeatureStatus = 'built' | 'testing' | 'planned'

export const features: Array<{
  title: string
  status: FeatureStatus
  text: string
  note: string
}> = [
  {
    title: '3D model, image & video upload',
    status: 'built',
    text: 'Upload GLB models (with >2048 px texture warning and browser resizer), PNG/JPEG/WebP images, MP4/WebM videos, and MP3/OGG audio.',
    note: '',
  },
  {
    title: 'Scene editor & publish',
    status: 'built',
    text: 'Place and transform models, images, and videos with undo/redo, autosave, and direct publishing.',
    note: '',
  },
  {
    title: 'QR code & Photo recognition AR',
    status: 'testing',
    text: 'Track printed AR QR Cards or custom target photos in the phone browser with MindAR.',
    note: 'Requires real-device verification across lighting and phone cameras.',
  },
  {
    title: 'SLAM surface placement AR',
    status: 'testing',
    text: 'Place full scenes (models, images, videos) via WebXR on Android Chrome or Quick Look on iPhone.',
    note: 'Tested on realme 6 Pro; full-scene WebXR needs broader phone checks.',
  },
  {
    title: 'AR 360° & Face Tracking',
    status: 'testing',
    text: 'Explore 360° camera/virtual scenes with motion sensors or anchor scenes to faces using MediaPipe.',
    note: 'Requires real-device verification on Android and iPhone.',
  },
  {
    title: 'Team, Settings & Analytics',
    status: 'built',
    text: 'Workspace member roles, email invites, workspace settings, and privacy-conscious view/AR counters.',
    note: 'Requires Phase 7 SQL migration in Supabase.',
  },
  {
    title: 'Geo Tracking',
    status: 'planned',
    text: 'Overlay virtual scenes by GPS coordinates and compass heading.',
    note: 'Disabled while GPS/compass alignment on phones is resolved.',
  },
]

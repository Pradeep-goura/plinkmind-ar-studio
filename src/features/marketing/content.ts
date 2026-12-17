export const howItWorks = [
  {
    title: 'Upload models & media',
    text: 'Add GLB 3D models (with built-in >2048 px texture compression), images, videos, and audio.',
  },
  {
    title: 'Author the scene',
    text: 'Place models, 3D primitives, text, images, videos, animations, tap actions, and product variants.',
  },
  {
    title: 'Publish & embed',
    text: 'Publish an immutable snapshot, copy a 2-click iframe embed, or download a trackable AR QR Card.',
  },
  {
    title: 'Scan and interact',
    text: 'Open on phones with zero app install across SLAM, Photo, QR, Geo GPS, AR 360°, and Face Tracking.',
  },
]

export const studioModules = [
  {
    tag: 'Design',
    title: '3D Scene & Primitives',
    text: 'Mix uploaded GLB assets with built-in geometric shapes, crisp 3D text labels, and custom scene lighting.',
  },
  {
    tag: 'Logic',
    title: 'Motion, Scenes & Timed Triggers',
    text: 'Animate objects, wire multi-scene stories, add sparkle particles, and schedule timed or tap triggers (audio, phone, email, links).',
  },
  {
    tag: 'Configurator',
    title: 'Variants, Capture & White-Label',
    text: 'Group product finish variants, let visitors snap & share AR photos, toggle white-label branding, or download a standalone HTML embed.',
  },
  {
    tag: 'Templates',
    title: 'Default Mode Examples',
    text: 'Every AR mode ships with a pre-built starter project so new creators can inspect how each experience is wired and works.',
  },
]

export const capabilities = [
  {
    title: '3D Primitives, Floating Text & PBR Lighting',
    detail:
      'Add parametric Box, Sphere, Cylinder, Torus, and Plane shapes with custom metalness/roughness, high-DPI canvas 3D labels, and ambient + key light controls without external tools.',
  },
  {
    title: 'QR Code & Photo Recognition (MindAR)',
    detail:
      'Bind scenes directly to printed Plinkmind AR QR Cards or your own poster/packaging artwork with automatic MindAR image compilation and lost-tracking recovery UI.',
  },
  {
    title: '3D Product Configurator & Website Embed',
    detail:
      'Define variant groups across objects so viewers switch finishes or options live, then copy a clean ?embed=1 iframe snippet onto landing pages or storefronts.',
  },
  {
    title: 'Animations & Interactive Tap Actions',
    detail:
      'Configure Spin, Float, or Pulse idle animations per object and attach tap raycasting triggers (toggle visibility, toggle spin, play audio clip, or open external link).',
  },
  {
    title: 'SLAM, AR 360° & Face Tracking Players',
    detail:
      'Whole-scene WebXR surface placement with pinch/drag gestures, iOS Quick Look fallback, gyroscope 360° camera overlay, and MediaPipe Face Landmarker anchoring.',
  },
  {
    title: 'Workspace Team Invites & Privacy Analytics',
    detail:
      'Manage Owner/Admin/Editor/Viewer roles, email invites, custom loading headlines, and privacy-conscious view/AR counters backed by PostgreSQL RLS.',
  },
]

// Potential use cases only. These are not claims about existing customers.
export const useCases = [
  'Education and immersive learning',
  'Healthcare and medical training',
  'Retail and product configurators',
  'Real estate and architecture',
  'Live packaging & print activations',
  'Manufacturing and industrial twins',
  'Cultural heritage & museums',
  'Virtual 360° tours and showrooms',
]

export type FeatureStatus = 'built' | 'testing' | 'planned'

export const features: Array<{
  title: string
  status: FeatureStatus
  text: string
  note: string
}> = [
  {
    title: '3D model, image & video upload + GLB optimizer',
    status: 'built',
    text: 'Upload GLB models (with >2048 px texture warning and browser resizer), PNG/JPEG/WebP images, MP4/WebM videos, and MP3/OGG audio.',
    note: '',
  },
  {
    title: 'Scene editor, primitives, 3D text & starter templates',
    status: 'built',
    text: 'Author models, geometric shapes, floating 3D text, custom lighting, and starter templates with undo/redo, autosave, and direct publishing.',
    note: '',
  },
  {
    title: 'Animations, Multi-Scene Stories & Interactive Triggers',
    status: 'built',
    text: 'Configure Spin, Float, or Pulse animations, build multi-scene interactive flows, schedule timed delays, add sparkle particle auras, and wire tap actions (toggle/show/hide objects, audio, URL, call, email, switch sub-scene).',
    note: '',
  },
  {
    title: 'SLAM, AR 360° & Face Tracking Players',
    status: 'testing',
    text: 'Whole-scene WebXR surface placement with pinch/drag gestures, iOS Quick Look fallback, gyroscope 360° camera/dome overlay, MediaPipe Face Landmarker anchoring, and AR Photo Capture & Share.',
    note: 'Requires real-device verification on Android and iPhone.',
  },
  {
    title: 'Team, Settings, White-Label & HTML Export',
    status: 'built',
    text: 'Workspace member roles, email invites, custom brand accent color, optional Plinkmind watermark removal, standalone HTML embed download, and privacy-conscious analytics counters.',
    note: 'Requires updated Phase 7 SQL migration in Supabase.',
  },
  {
    title: 'Geo Tracking AR (GPS & Compass)',
    status: 'testing',
    text: 'Place outdoor scenes by latitude/longitude with activation radius, weighted GPS smoothing, distant direction arrow beacon, and live Capture AR Photo.',
    note: 'Requires real outdoor smartphone GPS & compass testing.',
  },
]

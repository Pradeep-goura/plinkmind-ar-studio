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
    text: 'Open on phones with zero app install across SLAM, Photo, QR, AR 360°, and Face Tracking.',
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
    title: 'Motion & Tap Triggers',
    text: 'Animate objects (spin, float, pulse) and wire tap interactions to toggle visibility, play audio, or open links.',
  },
  {
    tag: 'Configurator',
    title: 'Variants & Website Embed',
    text: 'Group alternate meshes into instant product finish switchers and embed the 3D/AR stage anywhere.',
  },
  {
    tag: 'Templates',
    title: 'Starter Blueprints',
    text: 'Start blank or launch from pre-wired Showcase, Live Photo, QR Booth, 360° Showroom, or Face starters.',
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
    title: 'Animations, tap interactions & 3D variant configurator',
    status: 'built',
    text: 'Animate objects, wire tap triggers (play audio, toggle state, open link), group product finish variants, and embed via iframe (?embed=1).',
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
    text: 'Place full scenes (models, primitives, text, images, videos) via WebXR on Android Chrome or Quick Look on iPhone.',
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
    text: 'Workspace member roles, email invites, workspace settings, JSON scene export, and view/AR counters.',
    note: 'Requires Phase 7 SQL migration in Supabase.',
  },
  {
    title: 'Geo Tracking & VPS',
    status: 'planned',
    text: 'Overlay persistent virtual scenes by GPS coordinates, compass heading, and visual positioning.',
    note: 'Disabled in UI while phone GPS/compass alignment is resolved.',
  },
]

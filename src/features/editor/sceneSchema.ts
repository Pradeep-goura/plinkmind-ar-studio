import { z } from 'zod'

export const CURRENT_SCHEMA_VERSION = 1
export const MAX_OBJECTS = 200

const coordinate = z.number().min(-10000).max(10000)
const degrees = z.number().min(-3600).max(3600)
const scaleValue = z.number().min(0.001).max(1000)
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/)

export const animationTypeSchema = z.enum(['none', 'spin-y', 'float', 'pulse'])
export const tapActionSchema = z.enum(['none', 'toggle-spin', 'toggle-visible', 'play-audio', 'open-url'])
export const shapeGeometrySchema = z.enum(['box', 'sphere', 'cylinder', 'torus', 'plane'])
export const anchorOrientationSchema = z.enum(['flat', 'upright'])
export const slamPlacementSchema = z.enum(['floor', 'wall'])
export const ar360BackgroundSchema = z.enum(['camera', 'virtual', 'panorama'])
export const faceLandmarkSchema = z.enum(['nose', 'forehead', 'left-eye', 'right-eye', 'chin', 'mouth'])

export type FaceLandmark = z.infer<typeof faceLandmarkSchema>

export const FACE_LANDMARKS: Record<
  FaceLandmark,
  { label: string; index: number; previewPos: [number, number, number] }
> = {
  nose: { label: 'Nose Bridge (168)', index: 168, previewPos: [0, 0.04, 0.14] },
  forehead: { label: 'Forehead / Crown (10)', index: 10, previewPos: [0, 0.22, 0.09] },
  'left-eye': { label: 'Left Eye / Temple (159)', index: 159, previewPos: [-0.08, 0.07, 0.12] },
  'right-eye': { label: 'Right Eye / Temple (386)', index: 386, previewPos: [0.08, 0.07, 0.12] },
  mouth: { label: 'Mouth / Lips (13)', index: 13, previewPos: [0, -0.09, 0.13] },
  chin: { label: 'Chin / Jaw (152)', index: 152, previewPos: [0, -0.2, 0.1] },
}

const baseFields = {
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  visible: z.boolean(),
}

const transformFields = {
  position: z.tuple([coordinate, coordinate, coordinate]), // meters
  rotation: z.tuple([degrees, degrees, degrees]), // degrees
  scale: z.tuple([scaleValue, scaleValue, scaleValue]),
}

const interactiveFields = {
  animation: animationTypeSchema.optional(),
  animationSpeed: z.number().min(0.1).max(10).optional(),
  tapAction: tapActionSchema.optional(),
  tapUrl: z.string().trim().max(500).optional(),
  tapAudioId: z.string().uuid().optional(),
  variantGroup: z.string().trim().max(60).optional(),
  variantName: z.string().trim().max(60).optional(),
}

const modelObjectSchema = z.object({
  ...baseFields,
  type: z.literal('model'),
  assetId: z.string().uuid(),
  ...transformFields,
  ...interactiveFields,
})

const imageObjectSchema = z.object({
  ...baseFields,
  type: z.literal('image'),
  assetId: z.string().uuid(),
  ...transformFields,
  opacity: z.number().min(0).max(1).default(1),
  ...interactiveFields,
})

const videoObjectSchema = z.object({
  ...baseFields,
  type: z.literal('video'),
  assetId: z.string().uuid(),
  ...transformFields,
  opacity: z.number().min(0).max(1).default(1),
  loop: z.boolean().default(true),
  ...interactiveFields,
})

const shapeObjectSchema = z.object({
  ...baseFields,
  type: z.literal('shape'),
  geometry: shapeGeometrySchema,
  color: hexColor.default('#915cff'),
  metalness: z.number().min(0).max(1).default(0.35),
  roughness: z.number().min(0).max(1).default(0.35),
  opacity: z.number().min(0).max(1).default(1),
  ...transformFields,
  ...interactiveFields,
})

const textObjectSchema = z.object({
  ...baseFields,
  type: z.literal('text'),
  content: z.string().trim().min(1).max(200),
  color: hexColor.default('#f5f4f7'),
  backgroundColor: hexColor.optional(),
  fontSize: z.number().min(16).max(128).default(48),
  opacity: z.number().min(0).max(1).default(1),
  ...transformFields,
  ...interactiveFields,
})

const audioObjectSchema = z.object({
  ...baseFields,
  type: z.literal('audio'),
  assetId: z.string().uuid(),
  volume: z.number().min(0).max(1),
  loop: z.boolean(),
})

export const sceneSettingsSchema = z.object({
  ambientIntensity: z.number().min(0).max(3).default(0.85),
  keyIntensity: z.number().min(0).max(5).default(1.35),
  keyColor: hexColor.default('#ffffff'),
  autoRotate: z.boolean().default(false),
  loadingTitle: z.string().trim().max(80).optional(),
  qrCardFooter: z.string().trim().max(40).optional(),
  qrAnchorOrientation: anchorOrientationSchema.optional(),
  imageAnchorOrientation: anchorOrientationSchema.optional(),
  slamPlacement: slamPlacementSchema.optional(),
  allowViewerScale: z.boolean().optional(),
  allowViewerRotate: z.boolean().optional(),
  ar360BackgroundMode: ar360BackgroundSchema.optional(),
  faceLandmark: faceLandmarkSchema.optional(),
  faceOccluder: z.boolean().optional(),
  faceMirror: z.boolean().optional(),
})

export const sceneObjectSchema = z.discriminatedUnion('type', [
  modelObjectSchema,
  imageObjectSchema,
  videoObjectSchema,
  shapeObjectSchema,
  textObjectSchema,
  audioObjectSchema,
])

export const sceneSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    targetAssetId: z.string().uuid().optional(),
    panoramaAssetId: z.string().uuid().optional(),
    settings: sceneSettingsSchema.optional(),
    objects: z.array(sceneObjectSchema).max(MAX_OBJECTS),
  })
  .refine((scene) => new Set(scene.objects.map((object) => object.id)).size === scene.objects.length, {
    message: 'Object ids must be unique',
  })

export type Scene = z.infer<typeof sceneSchema>
export type SceneSettings = z.infer<typeof sceneSettingsSchema>
export type SceneObject = z.infer<typeof sceneObjectSchema>
export type ModelObject = z.infer<typeof modelObjectSchema>
export type ImageObject = z.infer<typeof imageObjectSchema>
export type VideoObject = z.infer<typeof videoObjectSchema>
export type ShapeObject = z.infer<typeof shapeObjectSchema>
export type TextObject = z.infer<typeof textObjectSchema>
export type AudioObject = z.infer<typeof audioObjectSchema>
export type VisualObject = ModelObject | ImageObject | VideoObject | ShapeObject | TextObject
export type AnimationType = z.infer<typeof animationTypeSchema>
export type TapAction = z.infer<typeof tapActionSchema>
export type ShapeGeometry = z.infer<typeof shapeGeometrySchema>
export type AnchorOrientation = z.infer<typeof anchorOrientationSchema>
export type SlamPlacement = z.infer<typeof slamPlacementSchema>
export type Ar360BackgroundMode = z.infer<typeof ar360BackgroundSchema>

export const DEFAULT_SCENE_SETTINGS: SceneSettings = {
  ambientIntensity: 0.85,
  keyIntensity: 1.35,
  keyColor: '#ffffff',
  autoRotate: false,
}

export function isVisualObject(object: SceneObject): object is VisualObject {
  return object.type !== 'audio'
}

export function isAssetObject(
  object: SceneObject,
): object is ModelObject | ImageObject | VideoObject | AudioObject {
  return 'assetId' in object
}

export type ParseSceneResult = { ok: true; scene: Scene } | { ok: false; message: string }

export function parseScene(raw: unknown, schemaVersion: number): ParseSceneResult {
  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      message: 'This scene was saved by a newer version of Plinkmind AR Studio. Please update the app.',
    }
  }
  const result = sceneSchema.safeParse(raw)
  if (!result.success) {
    return { ok: false, message: 'This scene data is not valid and could not be opened.' }
  }
  return { ok: true, scene: result.data }
}

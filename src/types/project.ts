export type ProjectStatus = 'draft' | 'published'

export type TrackingMode = 'surface' | 'qr' | 'image' | 'ar360' | 'face' | 'geo'

export type Project = {
  id: string
  name: string
  status: ProjectStatus
  trackingMode: TrackingMode
  updatedAt: string
}

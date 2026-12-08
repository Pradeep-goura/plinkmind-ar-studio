export type AssetKind = 'model' | 'audio' | 'image' | 'video'

export type Asset = {
  id: string
  workspaceId: string
  kind: AssetKind
  originalName: string
  storagePath: string
  mimeType: string
  sizeBytes: number
  createdAt: string
}

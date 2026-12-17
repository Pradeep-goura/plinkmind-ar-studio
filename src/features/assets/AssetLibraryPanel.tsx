import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import type { Asset } from '../../types/asset'
import type { ShapeGeometry } from '../editor/sceneSchema'
import { formatBytes } from './fileRules'

type AssetLibraryPanelProps = {
  assets: Asset[]
  full: boolean
  onAddModel: (asset: Asset) => void
  onAddImage: (asset: Asset) => void
  onAddVideo: (asset: Asset) => void
  onAddAudio: (asset: Asset) => void
  onAddShape: (geometry: ShapeGeometry) => void
  onAddText: (content: string) => void
  onAddParticles: () => void
}

const shapes: { id: ShapeGeometry; label: string }[] = [
  { id: 'box', label: '+ Box' },
  { id: 'sphere', label: '+ Sphere' },
  { id: 'cylinder', label: '+ Cylinder' },
  { id: 'torus', label: '+ Ring' },
  { id: 'plane', label: '+ Plane' },
]

export function AssetLibraryPanel({
  assets,
  full,
  onAddModel,
  onAddImage,
  onAddVideo,
  onAddAudio,
  onAddShape,
  onAddText,
  onAddParticles,
}: AssetLibraryPanelProps) {
  const [textDraft, setTextDraft] = useState('')
  const groups = [
    { title: '3D models', items: assets.filter((a) => a.kind === 'model'), onAdd: onAddModel },
    { title: 'Images', items: assets.filter((a) => a.kind === 'image'), onAdd: onAddImage },
    { title: 'Videos', items: assets.filter((a) => a.kind === 'video'), onAdd: onAddVideo },
    { title: 'Audio', items: assets.filter((a) => a.kind === 'audio'), onAdd: onAddAudio },
  ]

  return (
    <section aria-labelledby="library-heading" className="border-flash space-y-5 rounded-2xl p-4">
      <div>
        <h2 id="library-heading" className="text-base font-medium text-white">Studio elements</h2>
        <p className="mt-1 text-xs text-[#b2b0b7]">No upload required for shapes and 3D labels.</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {shapes.map((shape) => (
            <Button
              key={shape.id}
              variant="outline"
              className="px-2.5 py-1 text-xs"
              disabled={full}
              onClick={() => onAddShape(shape.id)}
            >
              {shape.label}
            </Button>
          ))}
          <Button
            variant="outline"
            className="px-2.5 py-1 text-xs"
            disabled={full}
            onClick={onAddParticles}
          >
            + Sparkles
          </Button>
        </div>
        <form
          className="mt-3 flex gap-1.5"
          onSubmit={(event) => {
            event.preventDefault()
            if (!textDraft.trim() || full) return
            onAddText(textDraft.trim())
            setTextDraft('')
          }}
        >
          <input
            type="text"
            value={textDraft}
            maxLength={120}
            onChange={(event) => setTextDraft(event.target.value)}
            placeholder="3D text caption..."
            aria-label="3D text label content"
            className="min-w-0 flex-1 rounded-full border border-white/15 bg-[#0d0b12] px-3 py-1 text-xs text-white placeholder:text-[#6f6d78]"
          />
          <Button type="submit" variant="outline" className="px-3 py-1 text-xs" disabled={full || !textDraft.trim()}>
            + Text
          </Button>
        </form>
      </div>

      <div className="border-t border-white/10 pt-4">
        <h3 className="mb-2.5 text-sm font-medium text-white">Uploaded assets</h3>
        {full && <p className="mb-2 text-xs text-amber-300">The scene has reached its object limit.</p>}
        {assets.length === 0 && (
          <p className="text-xs text-[#b2b0b7]">
            No assets yet.{' '}
            <Link to="/dashboard/assets" className="font-medium text-[#dd8bf6] underline">
              Upload files first.
            </Link>
          </p>
        )}
        {groups.map(
          (group) =>
            group.items.length > 0 && (
              <div key={group.title} className="mb-4 last:mb-0">
                <h4 className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#b2b0b7]">
                  {group.title}
                </h4>
                <ul className="space-y-2">
                  {group.items.map((asset) => (
                    <li key={asset.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="min-w-0 break-words text-[#f5f4f7]">
                        {asset.originalName}
                        <span className="block text-[11px] text-[#8f8c97]">
                          {formatBytes(asset.sizeBytes)}
                          {asset.kind === 'model' &&
                            asset.sizeBytes > 15 * 1024 * 1024 &&
                            ' · large: slow on phones'}
                        </span>
                      </span>
                      <Button
                        variant="outline"
                        className="px-2.5 py-1 text-xs"
                        disabled={full}
                        onClick={() => group.onAdd(asset)}
                        aria-label={`Add ${asset.originalName} to the scene`}
                      >
                        Add
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ),
        )}
      </div>
    </section>
  )
}

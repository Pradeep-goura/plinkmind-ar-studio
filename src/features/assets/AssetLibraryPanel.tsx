import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { formatBytes } from './fileRules'
import type { Asset } from '../../types/asset'

type AssetLibraryPanelProps = {
  assets: Asset[]
  full: boolean
  onAddModel: (asset: Asset) => void
  onAddImage: (asset: Asset) => void
  onAddVideo: (asset: Asset) => void
  onAddAudio: (asset: Asset) => void
}

export function AssetLibraryPanel({
  assets,
  full,
  onAddModel,
  onAddImage,
  onAddVideo,
  onAddAudio,
}: AssetLibraryPanelProps) {
  const groups = [
    { title: '3D models', items: assets.filter((a) => a.kind === 'model'), onAdd: onAddModel },
    { title: 'Images', items: assets.filter((a) => a.kind === 'image'), onAdd: onAddImage },
    { title: 'Videos', items: assets.filter((a) => a.kind === 'video'), onAdd: onAddVideo },
    { title: 'Audio', items: assets.filter((a) => a.kind === 'audio'), onAdd: onAddAudio },
  ]

  return (
    <section aria-labelledby="library-heading" className="rounded-card bg-brand-paper p-4">
      <h2 id="library-heading" className="mb-3 text-lg font-semibold">Asset library</h2>
      {full && <p className="mb-2 text-sm">The scene has reached its object limit.</p>}
      {assets.length === 0 && (
        <p className="text-sm">
          No assets yet. <Link to="/dashboard/assets" className="font-medium underline">Upload some first.</Link>
        </p>
      )}
      {groups.map(
        (group) =>
          group.items.length > 0 && (
            <div key={group.title} className="mb-4 last:mb-0">
              <h3 className="mb-2 text-sm font-semibold">{group.title}</h3>
              <ul className="space-y-2">
                {group.items.map((asset) => (
                  <li key={asset.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 break-words">
                      {asset.originalName}
                      <span className="block text-xs text-neutral-700">
                        {formatBytes(asset.sizeBytes)}
                        {asset.kind === 'model' && asset.sizeBytes > 15 * 1024 * 1024 && ' · large: may be slow on phones'}
                      </span>
                    </span>
                    <Button
                      variant="outline"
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
    </section>
  )
}

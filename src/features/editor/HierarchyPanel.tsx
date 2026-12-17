import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { Asset } from '../../types/asset'
import { isAssetObject } from './sceneSchema'
import type { Scene, SceneObject } from './sceneSchema'

type HierarchyPanelProps = {
  scene: Scene
  selectedId: string | null
  assetsById: Map<string, Asset>
  onSelect: (id: string) => void
  onToggleVisible: (id: string) => void
  onDelete: (id: string) => void
}

const typeLabels: Record<SceneObject['type'], string> = {
  model: '3D model',
  image: 'Image',
  video: 'Video',
  shape: 'Shape',
  text: '3D Text',
  particles: 'Sparkles',
  audio: 'Audio',
}

export function HierarchyPanel({
  scene,
  selectedId,
  assetsById,
  onSelect,
  onToggleVisible,
  onDelete,
}: HierarchyPanelProps) {
  return (
    <section aria-labelledby="hierarchy-heading" className="border-flash rounded-2xl p-4">
      <h2 id="hierarchy-heading" className="mb-3 text-base font-medium text-white">
        Scene objects ({scene.objects.length})
      </h2>
      {scene.objects.length === 0 ? (
        <p className="text-xs leading-relaxed text-[#b2b0b7]">
          Empty scene. Add a 3D shape, floating text, or an uploaded asset below.
        </p>
      ) : (
        <ul className="space-y-2">
          {scene.objects.map((object) => {
            const selected = object.id === selectedId
            const missing = isAssetObject(object) && !assetsById.has(object.assetId)
            return (
              <li
                key={object.id}
                className={`rounded-xl border p-2.5 transition ${
                  selected
                    ? 'border-[#dd8bf6] bg-[#915cff]/15'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(object.id)}
                  aria-current={selected ? 'true' : undefined}
                  className="block w-full text-left"
                >
                  <span
                    className={`block break-words text-sm font-medium ${
                      object.visible ? 'text-white' : 'text-[#6f6d78] line-through'
                    }`}
                  >
                    {object.name}
                  </span>
                  <span className="mt-1.5 flex flex-wrap gap-1">
                    <StatusBadge tone="info" label={typeLabels[object.type]} />
                    {'variantName' in object && object.variantName && (
                      <StatusBadge tone="sample" label={object.variantName} />
                    )}
                    {missing && <StatusBadge tone="planned" label="Asset missing" />}
                  </span>
                </button>
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="outline"
                    className="px-2.5 py-1 text-xs"
                    onClick={() => onToggleVisible(object.id)}
                    aria-label={`${object.visible ? 'Hide' : 'Show'} ${object.name}`}
                  >
                    {object.visible ? 'Hide' : 'Show'}
                  </Button>
                  <Button
                    variant="outline"
                    className="px-2.5 py-1 text-xs"
                    onClick={() => onDelete(object.id)}
                    aria-label={`Delete ${object.name}`}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

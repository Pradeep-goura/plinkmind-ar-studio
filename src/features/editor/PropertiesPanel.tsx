import type { Asset } from '../../types/asset'
import { NumberField } from './NumberField'
import {
  renameObject,
  setAudioSettings,
  setMediaSettings,
  setSceneSettings,
  setShapeSettings,
  setTextSettings,
  setTransform,
  setVisible,
  setVisualBehavior,
} from './sceneOps'
import { DEFAULT_SCENE_SETTINGS, isAssetObject, isVisualObject } from './sceneSchema'
import type { AnimationType, Scene, SceneObject, ShapeGeometry, TapAction } from './sceneSchema'

type Vec3 = [number, number, number]

type PropertiesPanelProps = {
  scene: Scene
  object: SceneObject | undefined
  asset: Asset | undefined
  onChange: (scene: Scene, key?: string) => void
}

const groups = [
  { key: 'position', label: 'Position (m)', min: -10000, max: 10000 },
  { key: 'rotation', label: 'Rotation (deg)', min: -3600, max: 3600 },
  { key: 'scale', label: 'Scale', min: 0.001, max: 1000 },
] as const

const axes = [
  { label: 'X', index: 0 },
  { label: 'Y', index: 1 },
  { label: 'Z', index: 2 },
] as const

function replaceAxis(values: Vec3, index: 0 | 1 | 2, next: number): Vec3 {
  const copy: Vec3 = [values[0], values[1], values[2]]
  copy[index] = next
  return copy
}

export function PropertiesPanel({ scene, object, asset, onChange }: PropertiesPanelProps) {
  const settings = { ...DEFAULT_SCENE_SETTINGS, ...scene.settings }
  const audioObjects = scene.objects.filter((item) => item.type === 'audio')

  if (!object) {
    return (
      <section aria-labelledby="properties-heading" className="border-flash space-y-4 rounded-2xl p-4">
        <div>
          <p className="text-eyebrow">Global stage</p>
          <h2 id="properties-heading" className="mt-1 text-base font-medium text-white">
            Scene &amp; lighting
          </h2>
          <p className="mt-1 text-xs text-[#b2b0b7]">Select an object in the viewport to inspect its properties.</p>
        </div>

        <div>
          <label htmlFor="scene-ambient" className="mb-1 block text-xs text-[#b2b0b7]">
            Ambient fill light ({settings.ambientIntensity.toFixed(2)})
          </label>
          <input
            id="scene-ambient"
            type="range"
            min={0}
            max={3}
            step={0.05}
            value={settings.ambientIntensity}
            onChange={(event) =>
              onChange(setSceneSettings(scene, { ambientIntensity: Number(event.target.value) }), 'scene:ambient')
            }
            className="w-full accent-[#dd8bf6]"
          />
        </div>

        <div>
          <label htmlFor="scene-key" className="mb-1 block text-xs text-[#b2b0b7]">
            Key directional light ({settings.keyIntensity.toFixed(2)})
          </label>
          <input
            id="scene-key"
            type="range"
            min={0}
            max={5}
            step={0.05}
            value={settings.keyIntensity}
            onChange={(event) =>
              onChange(setSceneSettings(scene, { keyIntensity: Number(event.target.value) }), 'scene:key')
            }
            className="w-full accent-[#dd8bf6]"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <label htmlFor="scene-key-color" className="text-xs text-[#b2b0b7]">Key light color</label>
          <input
            id="scene-key-color"
            type="color"
            value={settings.keyColor}
            onChange={(event) => onChange(setSceneSettings(scene, { keyColor: event.target.value }))}
            className="h-8 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[#f5f4f7]">
          <input
            type="checkbox"
            checked={settings.autoRotate}
            onChange={(event) => onChange(setSceneSettings(scene, { autoRotate: event.target.checked }))}
            className="accent-[#dd8bf6]"
          />
          Auto-rotate public 3D viewer
        </label>

        <div>
          <label htmlFor="scene-loading-title" className="mb-1 block text-xs text-[#b2b0b7]">
            Custom loading headline
          </label>
          <input
            id="scene-loading-title"
            key={settings.loadingTitle ?? ''}
            defaultValue={settings.loadingTitle ?? ''}
            maxLength={80}
            placeholder="Loading 3D view..."
            onBlur={(event) =>
              onChange(setSceneSettings(scene, { loadingTitle: event.target.value.trim() || undefined }))
            }
            className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-3 py-1.5 text-xs text-white"
          />
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="properties-heading" className="border-flash space-y-4 rounded-2xl p-4">
      <h2 id="properties-heading" className="text-base font-medium text-white">Properties</h2>

      <div>
        <label htmlFor="prop-name" className="mb-1 block text-xs text-[#b2b0b7]">Name</label>
        <input
          id="prop-name"
          key={`${object.id}:${object.name}`}
          defaultValue={object.name}
          maxLength={100}
          onBlur={(event) => {
            const next = event.target.value.trim()
            if (next && next !== object.name) onChange(renameObject(scene, object.id, next))
            else event.target.value = object.name
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
          className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-3 py-1.5 text-xs text-white"
        />
      </div>

      {isAssetObject(object) && (
        <p className="text-xs text-[#b2b0b7]">
          Asset: <strong className="text-white">{asset ? asset.originalName : 'missing'}</strong>
        </p>
      )}

      <label className="flex items-center gap-2 text-xs text-[#f5f4f7]">
        <input
          type="checkbox"
          checked={object.visible}
          onChange={(event) => onChange(setVisible(scene, object.id, event.target.checked))}
          className="accent-[#dd8bf6]"
        />
        Visible on stage
      </label>

      {isVisualObject(object) &&
        groups.map((group) => (
          <fieldset key={group.key}>
            <legend className="mb-1 text-xs font-medium text-[#b2b0b7]">{group.label}</legend>
            <div className="grid grid-cols-3 gap-2">
              {axes.map((axis) => (
                <NumberField
                  key={axis.label}
                  id={`prop-${group.key}-${axis.label}`}
                  label={axis.label}
                  min={group.min}
                  max={group.max}
                  value={object[group.key][axis.index] ?? 0}
                  onCommit={(next) => {
                    const updated = replaceAxis(object[group.key], axis.index, next)
                    const patch =
                      group.key === 'position'
                        ? { position: updated }
                        : group.key === 'rotation'
                          ? { rotation: updated }
                          : { scale: updated }
                    onChange(setTransform(scene, object.id, patch), `${object.id}:${group.key}`)
                  }}
                />
              ))}
            </div>
          </fieldset>
        ))}

      {object.type === 'shape' && (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">Shape material</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="shape-geo" className="mb-1 block text-xs text-[#b2b0b7]">Geometry</label>
              <select
                id="shape-geo"
                value={object.geometry}
                onChange={(event) =>
                  onChange(setShapeSettings(scene, object.id, { geometry: event.target.value as ShapeGeometry }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
              >
                <option value="box">Box</option>
                <option value="sphere">Sphere</option>
                <option value="cylinder">Cylinder</option>
                <option value="torus">Torus</option>
                <option value="plane">Plane</option>
              </select>
            </div>
            <div>
              <label htmlFor="shape-color" className="mb-1 block text-xs text-[#b2b0b7]">Color</label>
              <input
                id="shape-color"
                type="color"
                value={object.color}
                onChange={(event) => onChange(setShapeSettings(scene, object.id, { color: event.target.value }))}
                className="h-7 w-full cursor-pointer rounded border border-white/15 bg-transparent"
              />
            </div>
          </div>
          <div>
            <label htmlFor="shape-metal" className="block text-xs text-[#b2b0b7]">
              Metalness ({Math.round(object.metalness * 100)}%)
            </label>
            <input
              id="shape-metal"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={object.metalness}
              onChange={(event) =>
                onChange(setShapeSettings(scene, object.id, { metalness: Number(event.target.value) }), `${object.id}:metal`)
              }
              className="w-full accent-[#dd8bf6]"
            />
          </div>
          <div>
            <label htmlFor="shape-rough" className="block text-xs text-[#b2b0b7]">
              Roughness ({Math.round(object.roughness * 100)}%)
            </label>
            <input
              id="shape-rough"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={object.roughness}
              onChange={(event) =>
                onChange(setShapeSettings(scene, object.id, { roughness: Number(event.target.value) }), `${object.id}:rough`)
              }
              className="w-full accent-[#dd8bf6]"
            />
          </div>
        </div>
      )}

      {object.type === 'text' && (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">3D label</p>
          <div>
            <label htmlFor="text-content" className="mb-1 block text-xs text-[#b2b0b7]">Caption</label>
            <input
              id="text-content"
              key={`${object.id}:${object.content}`}
              defaultValue={object.content}
              maxLength={200}
              onBlur={(event) => {
                const next = event.target.value.trim()
                if (next && next !== object.content) onChange(setTextSettings(scene, object.id, { content: next }))
              }}
              className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="text-color" className="text-xs text-[#b2b0b7]">Text color</label>
            <input
              id="text-color"
              type="color"
              value={object.color}
              onChange={(event) => onChange(setTextSettings(scene, object.id, { color: event.target.value }))}
              className="h-7 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#f5f4f7]">
            <input
              type="checkbox"
              checked={Boolean(object.backgroundColor)}
              onChange={(event) =>
                onChange(setTextSettings(scene, object.id, { backgroundColor: event.target.checked ? '#121115' : undefined }))
              }
              className="accent-[#dd8bf6]"
            />
            Obsidian pill badge behind text
          </label>
        </div>
      )}

      {(object.type === 'image' || object.type === 'video' || object.type === 'shape' || object.type === 'text') && (
        <div>
          <label htmlFor="prop-opacity" className="mb-1 block text-xs text-[#b2b0b7]">
            Opacity: {Math.round(object.opacity * 100)}%
          </label>
          <input
            id="prop-opacity"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={object.opacity}
            onChange={(event) =>
              onChange(setMediaSettings(scene, object.id, { opacity: Number(event.target.value) }), `${object.id}:opacity`)
            }
            className="w-full accent-[#dd8bf6]"
          />
        </div>
      )}

      {object.type === 'video' && (
        <label className="flex items-center gap-2 text-xs text-[#f5f4f7]">
          <input
            type="checkbox"
            checked={object.loop}
            onChange={(event) => onChange(setMediaSettings(scene, object.id, { loop: event.target.checked }))}
            className="accent-[#dd8bf6]"
          />
          Loop video
        </label>
      )}

      {isVisualObject(object) && (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">
            Animation &amp; tap triggers
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="prop-anim" className="mb-1 block text-xs text-[#b2b0b7]">Animation</label>
              <select
                id="prop-anim"
                value={object.animation ?? 'none'}
                onChange={(event) =>
                  onChange(setVisualBehavior(scene, object.id, { animation: event.target.value as AnimationType }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
              >
                <option value="none">None</option>
                <option value="spin-y">Spin (Y)</option>
                <option value="float">Float</option>
                <option value="pulse">Pulse</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-tap" className="mb-1 block text-xs text-[#b2b0b7]">On tap</label>
              <select
                id="prop-tap"
                value={object.tapAction ?? 'none'}
                onChange={(event) =>
                  onChange(setVisualBehavior(scene, object.id, { tapAction: event.target.value as TapAction }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
              >
                <option value="none">None</option>
                <option value="toggle-spin">Toggle spin</option>
                <option value="toggle-visible">Hide on tap</option>
                <option value="play-audio">Play audio</option>
                <option value="open-url">Open URL</option>
              </select>
            </div>
          </div>

          {object.tapAction === 'open-url' && (
            <input
              type="url"
              key={`${object.id}:${object.tapUrl ?? ''}`}
              defaultValue={object.tapUrl ?? ''}
              placeholder="https://example.com"
              aria-label="Destination URL on tap"
              onBlur={(event) =>
                onChange(setVisualBehavior(scene, object.id, { tapUrl: event.target.value.trim() || undefined }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1.5 text-xs text-white"
            />
          )}

          {object.tapAction === 'play-audio' && audioObjects.length > 0 && (
            <select
              value={object.tapAudioId ?? audioObjects[0]?.id ?? ''}
              aria-label="Audio clip to play on tap"
              onChange={(event) =>
                onChange(setVisualBehavior(scene, object.id, { tapAudioId: event.target.value || undefined }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
            >
              {audioObjects.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}

          <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2">
            <div>
              <label htmlFor="prop-vgroup" className="mb-1 block text-xs text-[#b2b0b7]">Variant group</label>
              <input
                id="prop-vgroup"
                key={`${object.id}:${object.variantGroup ?? ''}`}
                defaultValue={object.variantGroup ?? ''}
                placeholder="e.g. Finish"
                maxLength={60}
                onBlur={(event) =>
                  onChange(setVisualBehavior(scene, object.id, { variantGroup: event.target.value.trim() || undefined }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="prop-vname" className="mb-1 block text-xs text-[#b2b0b7]">Option name</label>
              <input
                id="prop-vname"
                key={`${object.id}:${object.variantName ?? ''}`}
                defaultValue={object.variantName ?? ''}
                placeholder="e.g. Obsidian"
                maxLength={60}
                onBlur={(event) =>
                  onChange(setVisualBehavior(scene, object.id, { variantName: event.target.value.trim() || undefined }))
                }
                className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
              />
            </div>
          </div>
        </div>
      )}

      {object.type === 'audio' && (
        <>
          <div>
            <label htmlFor="prop-volume" className="mb-1 block text-xs text-[#b2b0b7]">
              Volume: {Math.round(object.volume * 100)}%
            </label>
            <input
              id="prop-volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={object.volume}
              onChange={(event) =>
                onChange(setAudioSettings(scene, object.id, { volume: Number(event.target.value) }), `${object.id}:volume`)
              }
              className="w-full accent-[#dd8bf6]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#f5f4f7]">
            <input
              type="checkbox"
              checked={object.loop}
              onChange={(event) => onChange(setAudioSettings(scene, object.id, { loop: event.target.checked }))}
              className="accent-[#dd8bf6]"
            />
            Loop audio
          </label>
          <p className="text-xs text-[#8f8c97]">
            Audio plays in the published experience when the visitor taps Play or triggers a tap action.
          </p>
        </>
      )}
    </section>
  )
}

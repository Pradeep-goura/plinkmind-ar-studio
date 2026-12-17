import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import type { Asset } from '../../types/asset'
import { NumberField } from './NumberField'
import {
  addTimedAction,
  getSubScenes,
  removeTimedAction,
  renameObject,
  setAudioSettings,
  setMediaSettings,
  setParticlesSettings,
  setSceneSettings,
  setShapeSettings,
  setTextSettings,
  setTransform,
  setVisible,
  setVisualBehavior,
} from './sceneOps'
import { DEFAULT_SCENE_SETTINGS, MAX_TIMED_ACTIONS, isAssetObject, isVisualObject } from './sceneSchema'
import type { AnimationType, Scene, SceneObject, ShapeGeometry, TapAction, TimedAction } from './sceneSchema'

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
  const visualObjects = scene.objects.filter(isVisualObject)
  const subScenes = getSubScenes(scene)
  const timedActions = scene.timedActions ?? []
  const [timedDelay, setTimedDelay] = useState(2.5)
  const [timedKind, setTimedKind] = useState<TimedAction['action']>('show-object')
  const [timedTargetId, setTimedTargetId] = useState('')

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

        <div className="space-y-3 border-t border-white/10 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">
            White-label &amp; branding
          </p>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="scene-brand-color" className="text-xs text-[#b2b0b7]">Accent brand color</label>
            <input
              id="scene-brand-color"
              type="color"
              value={settings.brandColor ?? '#dd8bf6'}
              onChange={(event) => onChange(setSceneSettings(scene, { brandColor: event.target.value }))}
              className="h-8 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#f5f4f7]">
            <input
              type="checkbox"
              checked={settings.hidePlinkmindBranding === true}
              onChange={(event) => onChange(setSceneSettings(scene, { hidePlinkmindBranding: event.target.checked }))}
              className="accent-[#dd8bf6]"
            />
            Hide Plinkmind badge &amp; watermark
          </label>
        </div>

        <div className="space-y-2.5 border-t border-white/10 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">
            Timed actions ({timedActions.length})
          </p>
          <p className="text-[11px] leading-relaxed text-[#b2b0b7]">
            Trigger object reveals, audio, or scene switches automatically after launch.
          </p>
          {timedActions.length > 0 && (
            <ul className="space-y-1.5">
              {timedActions.map((item) => {
                const targetObj = item.targetObjectId ? scene.objects.find((o) => o.id === item.targetObjectId)?.name : undefined
                const targetAudio = item.audioId ? audioObjects.find((a) => a.id === item.audioId)?.name : undefined
                const targetScene = item.targetSceneId ? subScenes.find((s) => s.id === item.targetSceneId)?.name : undefined
                return (
                  <li key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-[#f5f4f7]">
                    <span className="min-w-0 truncate">
                      @{item.delaySeconds}s · {item.action} {targetObj || targetAudio || targetScene || ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange(removeTimedAction(scene, item.id))}
                      className="shrink-0 text-[#b2b0b7] hover:text-white"
                      aria-label="Remove timed action"
                    >
                      Remove
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="grid grid-cols-[72px_1fr] gap-2">
            <input
              type="number"
              min={0.5}
              max={300}
              step={0.5}
              value={timedDelay}
              aria-label="Delay in seconds"
              onChange={(event) => setTimedDelay(Math.max(0.5, Number(event.target.value) || 0.5))}
              className="rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
            />
            <select
              aria-label="Timed action type"
              value={timedKind}
              onChange={(event) => {
                setTimedKind(event.target.value as TimedAction['action'])
                setTimedTargetId('')
              }}
              className="rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
            >
              <option value="show-object">Show object</option>
              <option value="hide-object">Hide object</option>
              <option value="toggle-visible">Toggle visibility</option>
              <option value="play-audio">Play audio</option>
              <option value="go-to-scene">Switch sub-scene</option>
            </select>
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Timed action target"
              value={timedTargetId}
              onChange={(event) => setTimedTargetId(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
            >
              <option value="">
                {timedKind === 'play-audio'
                  ? 'Select audio...'
                  : timedKind === 'go-to-scene'
                    ? 'Select sub-scene...'
                    : 'Select object...'}
              </option>
              {(timedKind === 'play-audio'
                ? audioObjects
                : timedKind === 'go-to-scene'
                  ? subScenes
                  : visualObjects
              ).map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.name}</option>
              ))}
            </select>
            <Button
              variant="outline"
              className="px-2.5 py-1 text-xs"
              disabled={timedActions.length >= MAX_TIMED_ACTIONS || !timedTargetId}
              onClick={() => {
                if (!timedTargetId) return
                onChange(
                  addTimedAction(scene, {
                    id: crypto.randomUUID(),
                    delaySeconds: timedDelay,
                    action: timedKind,
                    ...(timedKind === 'play-audio'
                      ? { audioId: timedTargetId }
                      : timedKind === 'go-to-scene'
                        ? { targetSceneId: timedTargetId }
                        : { targetObjectId: timedTargetId }),
                  }),
                )
              }}
            >
              + Add
            </Button>
          </div>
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

      {object.type === 'particles' && (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">Sparkles particle aura</p>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="particles-color" className="text-xs text-[#b2b0b7]">Particle color</label>
            <input
              id="particles-color"
              type="color"
              value={object.color}
              onChange={(event) => onChange(setParticlesSettings(scene, object.id, { color: event.target.value }))}
              className="h-7 w-12 cursor-pointer rounded border border-white/15 bg-transparent"
            />
          </div>
          <div>
            <label htmlFor="particles-count" className="block text-xs text-[#b2b0b7]">
              Sparkle count ({object.count})
            </label>
            <input
              id="particles-count"
              type="range"
              min={20}
              max={600}
              step={20}
              value={object.count}
              onChange={(event) =>
                onChange(setParticlesSettings(scene, object.id, { count: Number(event.target.value) }), `${object.id}:pcount`)
              }
              className="w-full accent-[#dd8bf6]"
            />
          </div>
          <div>
            <label htmlFor="particles-radius" className="block text-xs text-[#b2b0b7]">
              Spread radius ({object.radius.toFixed(1)} m)
            </label>
            <input
              id="particles-radius"
              type="range"
              min={0.4}
              max={10}
              step={0.2}
              value={object.radius}
              onChange={(event) =>
                onChange(setParticlesSettings(scene, object.id, { radius: Number(event.target.value) }), `${object.id}:pradius`)
              }
              className="w-full accent-[#dd8bf6]"
            />
          </div>
        </div>
      )}

      {(object.type === 'image' ||
        object.type === 'video' ||
        object.type === 'shape' ||
        object.type === 'text' ||
        object.type === 'particles') && (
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
                <option value="toggle-visible">Hide this on tap</option>
                <option value="show-object">Show another object</option>
                <option value="hide-object">Hide another object</option>
                <option value="play-audio">Play audio</option>
                <option value="go-to-scene">Go to sub-scene</option>
                <option value="open-url">Open URL</option>
                <option value="call-phone">Call phone number</option>
                <option value="send-email">Send email</option>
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

          {object.tapAction === 'call-phone' && (
            <input
              type="tel"
              key={`${object.id}:${object.tapPhone ?? ''}`}
              defaultValue={object.tapPhone ?? ''}
              placeholder="+1 555 010 9988"
              aria-label="Phone number on tap"
              onBlur={(event) =>
                onChange(setVisualBehavior(scene, object.id, { tapPhone: event.target.value.trim() || undefined }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1.5 text-xs text-white"
            />
          )}

          {object.tapAction === 'send-email' && (
            <input
              type="email"
              key={`${object.id}:${object.tapEmail ?? ''}`}
              defaultValue={object.tapEmail ?? ''}
              placeholder="hello@plinkmind.tech"
              aria-label="Email address on tap"
              onBlur={(event) =>
                onChange(setVisualBehavior(scene, object.id, { tapEmail: event.target.value.trim() || undefined }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1.5 text-xs text-white"
            />
          )}

          {(object.tapAction === 'show-object' || object.tapAction === 'hide-object') && (
            <select
              value={object.tapTargetObjectId ?? ''}
              aria-label="Target object on tap"
              onChange={(event) =>
                onChange(setVisualBehavior(scene, object.id, { tapTargetObjectId: event.target.value || undefined }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
            >
              <option value="">Choose object to {object.tapAction === 'show-object' ? 'show' : 'hide'}...</option>
              {visualObjects
                .filter((v) => v.id !== object.id)
                .map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
            </select>
          )}

          {object.tapAction === 'go-to-scene' && (
            <select
              value={object.tapSceneId ?? subScenes[0]?.id ?? ''}
              aria-label="Destination sub-scene on tap"
              onChange={(event) =>
                onChange(setVisualBehavior(scene, object.id, { tapSceneId: event.target.value || undefined }))
              }
              className="w-full rounded-lg border border-white/15 bg-[#0d0b12] px-2 py-1 text-xs text-white"
            >
              {subScenes.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </select>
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

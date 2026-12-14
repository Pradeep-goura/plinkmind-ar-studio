import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import { isWebGLAvailable } from '../../lib/utils/webgl'
import type { Asset } from '../../types/asset'
import { createAssetUrl } from '../assets/assetsApi'
import { isAssetObject, isVisualObject } from './sceneSchema'
import type { Scene } from './sceneSchema'
import { ViewportEngine } from './viewport/ViewportEngine'
import type { TransformMode } from './viewport/ViewportEngine'
import type { ModelTransform } from './viewport/transformMath'

type ViewportProps = {
  scene: Scene
  assets: Asset[]
  selectedId: string | null
  mode: TransformMode
  playing: boolean
  onModeChange: (mode: TransformMode) => void
  onSelect: (id: string | null) => void
  onTransformEnd: (id: string, transform: ModelTransform) => void
}

const modes: { value: TransformMode; label: string; key: string }[] = [
  { value: 'translate', label: 'Move', key: 'W' },
  { value: 'rotate', label: 'Rotate', key: 'E' },
  { value: 'scale', label: 'Scale', key: 'R' },
]

export default function Viewport(props: ViewportProps) {
  const { scene, assets, selectedId, mode, playing, onModeChange, onSelect, onTransformEnd } = props
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<ViewportEngine | null>(null)
  const requestedRef = useRef(new Set<string>())
  const callbacksRef = useRef({ onSelect, onTransformEnd })
  const [urls, setUrls] = useState<Map<string, string>>(new Map())
  const [failed, setFailed] = useState<Set<string>>(new Set())
  const [snap, setSnap] = useState(false)
  const webglOk = useMemo(() => isWebGLAvailable(), [])

  const assetsById = useMemo(() => new Map(assets.map((asset) => [asset.id, asset])), [assets])
  const visualObjects = useMemo(() => scene.objects.filter(isVisualObject), [scene])
  const missing = useMemo(() => {
    const ids = new Set<string>(failed)
    for (const object of visualObjects) {
      if (isAssetObject(object) && !assetsById.has(object.assetId)) ids.add(object.assetId)
    }
    return ids
  }, [visualObjects, assetsById, failed])

  useEffect(() => {
    callbacksRef.current = { onSelect, onTransformEnd }
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container || !webglOk) return
    const engine = new ViewportEngine(container, {
      onSelect: (id) => callbacksRef.current.onSelect(id),
      onTransformEnd: (id, transform) => callbacksRef.current.onTransformEnd(id, transform),
      onAssetFailed: (assetId) => setFailed((previous) => new Set(previous).add(assetId)),
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [webglOk])

  useEffect(() => {
    for (const object of visualObjects) {
      if (!isAssetObject(object)) continue
      const asset = assetsById.get(object.assetId)
      if (!asset || requestedRef.current.has(asset.id)) continue
      requestedRef.current.add(asset.id)
      createAssetUrl(asset.storagePath)
        .then((url) => setUrls((previous) => new Map(previous).set(asset.id, url)))
        .catch((error: unknown) => {
          console.error('Could not create a visual asset link', error)
          setFailed((previous) => new Set(previous).add(asset.id))
        })
    }
  }, [visualObjects, assetsById])

  useEffect(() => {
    engineRef.current?.syncObjects(visualObjects, urls, missing)
  }, [visualObjects, urls, missing])

  useEffect(() => {
    engineRef.current?.setLighting(scene.settings, false)
  }, [scene.settings])

  useEffect(() => {
    engineRef.current?.setAnimate(playing)
  }, [playing])

  useEffect(() => {
    engineRef.current?.setSelected(selectedId)
  }, [selectedId, visualObjects])

  useEffect(() => {
    engineRef.current?.setMode(mode)
  }, [mode])

  useEffect(() => {
    engineRef.current?.setSnap(snap)
  }, [snap])

  if (!webglOk) {
    return (
      <section aria-label="3D viewport" className="border-flash rounded-2xl p-6">
        <Notice tone="warning" title="3D viewport is not available">
          This browser or device cannot run WebGL. You can still edit values in the Properties panel.
        </Notice>
      </section>
    )
  }

  return (
    <section aria-label="3D viewport" className="space-y-3">
      <div role="toolbar" aria-label="Viewport tools" className="flex flex-wrap items-center gap-2">
        {modes.map((item) => (
          <Button
            key={item.value}
            variant={mode === item.value ? 'primary' : 'outline'}
            className="px-3.5 py-1.5 text-xs"
            aria-pressed={mode === item.value}
            onClick={() => onModeChange(item.value)}
          >
            {item.label} ({item.key})
          </Button>
        ))}
        <label className="ml-1 flex items-center gap-2 text-xs text-[#b2b0b7]">
          <input
            type="checkbox"
            checked={snap}
            onChange={(event) => setSnap(event.target.checked)}
            className="accent-[#dd8bf6]"
          />
          Grid snap
        </label>
        <Button variant="outline" className="px-3.5 py-1.5 text-xs" onClick={() => engineRef.current?.frame(selectedId)}>
          Frame
        </Button>
        <Button variant="outline" className="px-3.5 py-1.5 text-xs" onClick={() => engineRef.current?.resetView()}>
          Reset camera
        </Button>
      </div>

      {missing.size > 0 && (
        <Notice tone="warning">
          Some models are missing or could not be loaded. They appear as red boxes.
        </Notice>
      )}

      <div
        ref={containerRef}
        role="img"
        aria-label="3D scene editor viewport"
        className="border-flash h-[62vh] min-h-[430px] w-full overflow-hidden rounded-[1.5rem]"
      />
      <p className="text-xs text-[#8f8c97]">
        Click an object to select and drag handles. Drag empty space to orbit, scroll to zoom. Keys: W
        move, E rotate, R scale, Esc deselect.
      </p>
    </section>
  )
}

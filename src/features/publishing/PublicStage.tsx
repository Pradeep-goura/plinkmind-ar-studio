import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import { isWebGLAvailable } from '../../lib/utils/webgl'
import type { SceneSettings, VisualObject } from '../editor/sceneSchema'
import { ViewportEngine } from '../editor/viewport/ViewportEngine'
import { executeVisualTap } from '../editor/viewport/sceneMotion'

type PublicStageProps = {
  models: VisualObject[]
  urls: ReadonlyMap<string, string>
  missing: ReadonlySet<string>
  settings?: SceneSettings
  onPlayAudio?: (audioId?: string) => void
  onToggleTarget?: (objectId: string, mode: 'show' | 'hide' | 'toggle') => void
  onGoToScene?: (sceneId: string) => void
  compact?: boolean
}

export default function PublicStage({
  models,
  urls,
  missing,
  settings,
  onPlayAudio,
  onToggleTarget,
  onGoToScene,
  compact = false,
}: PublicStageProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<ViewportEngine | null>(null)
  const handlersRef = useRef({ onPlayAudio, onToggleTarget, onGoToScene })
  useEffect(() => {
    handlersRef.current = { onPlayAudio, onToggleTarget, onGoToScene }
  }, [onPlayAudio, onToggleTarget, onGoToScene])
  const framedRef = useRef(false)
  const webglOk = useMemo(() => isWebGLAvailable(), [])

  // Build configurator variant groups: groupName -> list of objects sharing that group.
  const variantGroups = useMemo(() => {
    const groups = new Map<string, VisualObject[]>()
    for (const item of models) {
      const g = item.variantGroup?.trim()
      if (!g) continue
      const list = groups.get(g) ?? []
      list.push(item)
      groups.set(g, list)
    }
    return [...groups.entries()].filter(([, list]) => list.length > 1)
  }, [models])

  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({})

  const effectiveModels = useMemo(() => {
    if (variantGroups.length === 0) return models
    const activeByGroup = new Map<string, string>()
    for (const [group, items] of variantGroups) {
      const picked = selectedVariants[group]
      const fallback = items.find((i) => i.visible)?.id ?? items[0]?.id
      if (picked ?? fallback) activeByGroup.set(group, picked ?? fallback)
    }
    return models.map((item) => {
      const g = item.variantGroup?.trim()
      if (!g || !activeByGroup.has(g)) return item
      return { ...item, visible: activeByGroup.get(g) === item.id }
    })
  }, [models, variantGroups, selectedVariants])

  useEffect(() => {
    const container = containerRef.current
    if (!container || !webglOk) return

    const engine = new ViewportEngine(
      container,
      {
        onSelect: () => undefined,
        onTransformEnd: () => undefined,
        onAssetFailed: () => undefined,
        onObjectTap: (_id, group) => {
          if (executeVisualTap(group, handlersRef.current)) {
            engine.requestRender()
          }
        },
        onSettled: () => {
          if (!framedRef.current) {
            framedRef.current = true
            engine.frame(null)
          }
        },
      },
      { maxPixelRatio: 1.5, environment: true, animate: true },
    )
    engineRef.current = engine

    return () => {
      engine.dispose()
      engineRef.current = null
      framedRef.current = false
    }
  }, [webglOk])

  useEffect(() => {
    engineRef.current?.syncObjects(effectiveModels, urls, missing)
  }, [effectiveModels, urls, missing])

  useEffect(() => {
    engineRef.current?.setLighting(settings, true)
  }, [settings])

  if (!webglOk) {
    return (
      <Notice tone="warning" title="3D view is not available">
        This browser or device cannot run WebGL, which the 3D view needs.
      </Notice>
    )
  }

  return (
    <div className="min-w-0 space-y-3">
      <div
        ref={containerRef}
        role="img"
        aria-label="3D view of the experience"
        className={`border-flash w-full min-w-0 overflow-hidden rounded-[1.5rem] ${
          compact ? 'h-[78vh] min-h-[360px]' : 'h-[55vh] min-h-[340px]'
        }`}
      />

      {variantGroups.length > 0 && (
        <div className="border-flash flex flex-wrap items-center gap-4 rounded-2xl px-4 py-3">
          {variantGroups.map(([group, items]) => {
            const currentId = selectedVariants[group] ?? items.find((i) => i.visible)?.id ?? items[0]?.id
            return (
              <div key={group} className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">
                  {group}:
                </span>
                {items.map((item) => {
                  const active = currentId === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedVariants((prev) => ({ ...prev, [group]: item.id }))}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        active
                          ? 'btn-flash text-white'
                          : 'border border-white/15 bg-white/[0.05] text-[#b2b0b7] hover:text-white'
                      }`}
                    >
                      {item.variantName?.trim() || item.name}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" className="px-4 py-1.5 text-xs" onClick={() => engineRef.current?.frame(null)}>
          Reset view
        </Button>
        <p className="text-xs text-[#b2b0b7]">
          Drag to orbit, pinch/scroll to zoom, tap interactive objects to trigger actions.
        </p>
      </div>
    </div>
  )
}

import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { z } from 'zod'
import { Notice } from '../components/ui/Notice'
import { listAssets } from '../features/assets/assetsApi'
import { AssetLibraryPanel } from '../features/assets/AssetLibraryPanel'
import { EditorToolbar } from '../features/editor/EditorToolbar'
import { HierarchyPanel } from '../features/editor/HierarchyPanel'
import { PropertiesPanel } from '../features/editor/PropertiesPanel'
import {
  addAudio,
  addImage,
  addModel,
  addShape,
  addText,
  addVideo,
  findObject,
  removeObject,
  setTargetAssetId,
  setTransform,
  setVisible,
} from '../features/editor/sceneOps'
import { MAX_OBJECTS, isAssetObject } from '../features/editor/sceneSchema'
import type { ShapeGeometry } from '../features/editor/sceneSchema'
import { useSceneEditor } from '../features/editor/useSceneEditor'
import { getProject } from '../features/projects/projectsApi'
import { TRACKING_MODE_LABELS } from '../features/projects/trackingModes'
import { buildExperienceUrl } from '../features/publishing/experienceUrl'
import { publishProject } from '../features/publishing/publishApi'
import { errorMessage } from '../lib/utils/errors'
import type { Asset } from '../types/asset'
import type { Project } from '../types/project'
import type { TransformMode } from '../features/editor/viewport/ViewportEngine'

const Viewport = lazy(() => import('../features/editor/Viewport'))
type ExtraState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; project: Project; assets: Asset[] }

function SceneEditor({ projectId }: { projectId: string }) {
  const editor = useSceneEditor(projectId)
  const { scene, change, undo, redo, saveNow } = editor
  const [extra, setExtra] = useState<ExtraState>({ status: 'loading' })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mode, setMode] = useState<TransformMode>('translate')
  const [playing, setPlaying] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishNotice, setPublishNotice] = useState<{ tone: 'success' | 'error'; text: string; url?: string } | null>(null)

  useEffect(() => {
    let ignore = false
    Promise.all([getProject(projectId), listAssets()])
      .then(([project, assets]) => {
        if (!ignore) setExtra({ status: 'ready', project, assets })
      })
      .catch((error: unknown) => {
        if (!ignore) setExtra({ status: 'error', message: errorMessage(error) })
      })
    return () => {
      ignore = true
    }
  }, [projectId])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return
      const modifier = event.ctrlKey || event.metaKey
      const key = event.key.toLowerCase()
      if (!modifier && !event.altKey) {
        if (key === 'w') setMode('translate')
        else if (key === 'e') setMode('rotate')
        else if (key === 'r') setMode('scale')
        else if (event.key === 'Escape') setSelectedId(null)
      }

      if (modifier && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
      } else if (modifier && key === 'y') {
        event.preventDefault()
        redo()
      } else if (event.key === 'Delete' && selectedId) {
        event.preventDefault()
        change(removeObject(scene, selectedId))
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo, change, scene, selectedId])

  if (editor.load.status === 'error' || extra.status === 'error') {
    const message = editor.load.status === 'error' ? editor.load.message : extra.status === 'error' ? extra.message : ''
    return (
      <div className="mx-auto max-w-xl space-y-3 p-8">
        <Notice tone="error" title="Could not open the editor">{message}</Notice>
        <Link to="/dashboard" className="font-medium text-[#dd8bf6] underline">Back to projects</Link>
      </div>
    )
  }
  if (editor.load.status === 'loading' || extra.status === 'loading') {
    return <p role="status" className="p-8 text-sm text-[#dd8bf6]">Loading the editor...</p>
  }

  const assetsById = new Map(extra.assets.map((asset) => [asset.id, asset]))
  const imageAssets = extra.assets.filter((asset) => asset.kind === 'image')
  const selected = selectedId ? findObject(scene, selectedId) : undefined

  function handleAddModel(asset: Asset) {
    const id = crypto.randomUUID()
    change(addModel(scene, asset, id))
    setSelectedId(id)
  }

  function handleAddImage(asset: Asset) {
    const id = crypto.randomUUID()
    change(addImage(scene, asset, id))
    setSelectedId(id)
  }

  function handleAddVideo(asset: Asset) {
    const id = crypto.randomUUID()
    change(addVideo(scene, asset, id))
    setSelectedId(id)
  }

  function handleAddAudio(asset: Asset) {
    const id = crypto.randomUUID()
    change(addAudio(scene, asset, id))
    setSelectedId(id)
  }

  function handleAddShape(geometry: ShapeGeometry) {
    const id = crypto.randomUUID()
    change(addShape(scene, geometry, id))
    setSelectedId(id)
  }

  function handleAddText(content: string) {
    const id = crypto.randomUUID()
    change(addText(scene, content, id))
    setSelectedId(id)
  }

  function handleToggleVisible(id: string) {
    const object = findObject(scene, id)
    if (object) change(setVisible(scene, id, !object.visible))
  }

  function handleDelete(id: string) {
    change(removeObject(scene, id))
    if (selectedId === id) setSelectedId(null)
  }

  async function handlePublish() {
    setPublishing(true)
    setPublishNotice(null)
    try {
      const saved = await saveNow()
      if (!saved) {
        setPublishNotice({ tone: 'error', text: 'Save your latest changes before publishing.' })
        return
      }
      const result = await publishProject(projectId)
      const url = buildExperienceUrl(window.location.origin, result.slug)
      setPublishNotice({
        tone: 'success',
        text: `Published version ${result.version}.`,
        url,
      })
    } catch (error) {
      setPublishNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="min-h-screen">
      <EditorToolbar
        projectName={extra.project.name}
        trackingLabel={TRACKING_MODE_LABELS[extra.project.trackingMode]}
        canUndo={editor.canUndo}
        canRedo={editor.canRedo}
        onUndo={undo}
        onRedo={redo}
        playing={playing}
        onTogglePlay={() => setPlaying((p) => !p)}
        saveLabel={editor.saveLabel}
        saveMessage={editor.saveMessage}
        onRetry={editor.retry}
        publishing={publishing}
        onPublish={() => void handlePublish()}
      />

      {publishNotice && (
        <div className="mx-auto max-w-[1440px] px-4 pt-3">
          <Notice tone={publishNotice.tone}>
            <span>{publishNotice.text}</span>{' '}
            {publishNotice.url && (
              <a href={publishNotice.url} target="_blank" rel="noreferrer" className="font-medium underline">
                Open live AR link -&gt;
              </a>
            )}
          </Notice>
        </div>
      )}

      {extra.project.trackingMode === 'image' && (
        <div className="mx-auto max-w-[1440px] px-4 pt-3">
          <div className="border-flash flex flex-wrap items-center gap-3 rounded-2xl p-3.5 text-sm">
            <label htmlFor="target-image-select" className="font-medium text-white">
              Photo recognition target image:
            </label>
            <select
              id="target-image-select"
              value={scene.targetAssetId ?? ''}
              onChange={(event) => change(setTargetAssetId(scene, event.target.value || undefined))}
              className="rounded-lg border border-white/15 bg-[#0d0b12] px-3 py-1.5 text-xs text-white"
            >
              <option value="">Choose an uploaded image...</option>
              {imageAssets.map((img) => (
                <option key={img.id} value={img.id}>{img.originalName}</option>
              ))}
            </select>
            <span className="text-xs text-[#b2b0b7]">
              High-contrast, detailed artwork tracks fastest on phone cameras.
            </span>
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-[1440px] gap-4 p-4 lg:grid-cols-[290px_1fr_320px]">
        <div className="space-y-4">
          <HierarchyPanel
            scene={scene}
            selectedId={selectedId}
            assetsById={assetsById}
            onSelect={setSelectedId}
            onToggleVisible={handleToggleVisible}
            onDelete={handleDelete}
          />
          <AssetLibraryPanel
            assets={extra.assets}
            full={scene.objects.length >= MAX_OBJECTS}
            onAddModel={handleAddModel}
            onAddImage={handleAddImage}
            onAddVideo={handleAddVideo}
            onAddAudio={handleAddAudio}
            onAddShape={handleAddShape}
            onAddText={handleAddText}
          />
        </div>

        <Suspense fallback={<p role="status" className="text-sm text-[#dd8bf6]">Loading the 3D viewport...</p>}>
          <Viewport
            scene={scene}
            assets={extra.assets}
            selectedId={selectedId}
            mode={mode}
            playing={playing}
            onModeChange={setMode}
            onSelect={setSelectedId}
            onTransformEnd={(id, transform) => change(setTransform(scene, id, transform))}
          />
        </Suspense>

        <PropertiesPanel
          scene={scene}
          object={selected}
          asset={selected && isAssetObject(selected) ? assetsById.get(selected.assetId) : undefined}
          onChange={change}
        />
      </div>
    </div>
  )
}

export function EditorPage() {
  const { projectId } = useParams()
  const parsed = z.string().uuid().safeParse(projectId)

  if (!parsed.success) {
    return (
      <div className="mx-auto max-w-xl space-y-3 p-8">
        <Notice tone="error" title="Project not found">This editor link is not valid.</Notice>
        <Link to="/dashboard" className="font-medium text-[#dd8bf6] underline">Back to projects</Link>
      </div>
    )
  }
  return <SceneEditor key={parsed.data} projectId={parsed.data} />
}

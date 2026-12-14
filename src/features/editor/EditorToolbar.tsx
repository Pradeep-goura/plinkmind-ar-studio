import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import type { SaveLabel } from './useSceneEditor'

const labels: Record<SaveLabel, string> = {
  saved: 'All changes saved',
  unsaved: 'Unsaved changes',
  saving: 'Saving...',
  error: 'Save failed',
  conflict: 'Not saved: scene changed elsewhere',
}

type EditorToolbarProps = {
  projectName: string
  trackingLabel: string
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  playing: boolean
  onTogglePlay: () => void
  saveLabel: SaveLabel
  saveMessage: string
  onRetry: () => void
  publishing: boolean
  onPublish: () => void
}

export function EditorToolbar(props: EditorToolbarProps) {
  const {
    projectName,
    trackingLabel,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    playing,
    onTogglePlay,
    saveLabel,
    saveMessage,
    onRetry,
    publishing,
    onPublish,
  } = props

  return (
    <header className="nav-scrim sticky top-0 z-30 border-b border-white/10">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-3">
        <Link
          to="/dashboard"
          className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#f5f4f7] hover:border-[#dd8bf6]"
        >
          &lt;- Projects
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-medium text-white">{projectName}</h1>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#dd8bf6]">{trackingLabel}</p>
        </div>

        <Button
          variant={playing ? 'primary' : 'outline'}
          className="px-3.5 py-1.5 text-xs"
          aria-pressed={playing}
          onClick={onTogglePlay}
        >
          {playing ? 'Pause preview' : 'Play animations'}
        </Button>
        <Button variant="outline" className="px-3.5 py-1.5 text-xs" disabled={!canUndo} onClick={onUndo}>
          Undo
        </Button>
        <Button variant="outline" className="px-3.5 py-1.5 text-xs" disabled={!canRedo} onClick={onRedo}>
          Redo
        </Button>
        <p aria-live="polite" className="font-mono text-xs text-[#b2b0b7]">
          {labels[saveLabel]}
        </p>
        <Button disabled={publishing || saveLabel === 'saving'} className="px-4 py-1.5 text-xs" onClick={onPublish}>
          {publishing ? 'Publishing...' : 'Publish'}
        </Button>
      </div>

      {saveLabel === 'error' && (
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 pb-3">
          <div className="min-w-0 flex-1">
            <Notice tone="error" title="Could not save">{saveMessage}</Notice>
          </div>
          <Button onClick={onRetry}>Retry</Button>
        </div>
      )}
      {saveLabel === 'conflict' && (
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 pb-3">
          <div className="min-w-0 flex-1">
            <Notice tone="warning" title="Your recent changes are not saved">{saveMessage}</Notice>
          </div>
          <Button onClick={() => window.location.reload()}>Reload</Button>
        </div>
      )}
    </header>
  )
}

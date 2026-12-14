import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button, ButtonLink } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { Project } from '../../types/project'
import type { PublishInfo } from '../publishing/publishApi'
import { PublishPanel } from '../publishing/PublishPanel'
import type { ProjectAnalytics } from './projectsApi'
import { TRACKING_MODE_LABELS } from './trackingModes'

type ProjectCardProps = {
  project: Project
  publishInfo: PublishInfo | undefined
  analytics?: ProjectAnalytics
  busy: boolean
  onRename: (name: string) => void
  onDuplicate: () => void
  onDelete: () => void
  onPublish: () => void
  onUnpublish: () => void
}

type Mode = 'view' | 'rename' | 'delete'

export function ProjectCard(props: ProjectCardProps) {
  const { project, publishInfo, analytics, busy, onRename, onDuplicate, onDelete, onPublish, onUnpublish } = props
  const [mode, setMode] = useState<Mode>('view')

  function submitRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '')
    setMode('view')
    onRename(name)
  }

  return (
    <li className="border-flash hover-glow rounded-2xl p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <StatusBadge
          tone={project.status === 'published' ? 'published' : 'draft'}
          label={project.status === 'draft' ? 'Draft' : 'Published'}
        />
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#dd8bf6]">
          {TRACKING_MODE_LABELS[project.trackingMode]}
        </span>
      </div>
      <h3 className="break-words text-xl font-medium text-white">{project.name}</h3>
      <p className="mt-1 text-xs text-[#b2b0b7]">
        Updated{' '}
        {new Date(project.updatedAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}
      </p>
      {analytics && (
        <p className="mt-1.5 font-mono text-xs text-[#8f8c97]">
          {analytics.views} views · {analytics.arStarts} AR starts
          {analytics.targetFounds > 0 && ` · ${analytics.targetFounds} target locks`}
        </p>
      )}

      {mode === 'rename' && (
        <form className="mt-4 space-y-2" onSubmit={submitRename}>
          <label htmlFor={`rename-${project.id}`} className="block text-xs font-medium text-[#b2b0b7]">
            New name
          </label>
          <input
            id={`rename-${project.id}`}
            name="name"
            defaultValue={project.name}
            required
            className="w-full rounded-xl border border-white/15 bg-[#0d0b12] px-3 py-2 text-sm text-white"
          />
          <div className="flex gap-2">
            <Button type="submit" className="px-4 py-1.5 text-xs" disabled={busy}>Save</Button>
            <Button variant="outline" className="px-4 py-1.5 text-xs" onClick={() => setMode('view')}>Cancel</Button>
          </div>
        </form>
      )}

      {mode === 'delete' && (
        <div
          className="mt-4 rounded-xl border border-[#ff6367]/45 bg-[#361015]/70 p-3.5 text-xs text-[#ffd2d3]"
          role="group"
          aria-label="Confirm delete"
        >
          <p>
            Delete &ldquo;{project.name}&rdquo;? This cannot be undone.
            {project.status === 'published' &&
              ' Its public link and QR code will stop working.'}
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              className="px-4 py-1.5 text-xs"
              disabled={busy}
              onClick={() => {
                setMode('view')
                onDelete()
              }}
            >
              Yes, delete
            </Button>
            <Button variant="outline" className="px-4 py-1.5 text-xs" onClick={() => setMode('view')}>Cancel</Button>
          </div>
        </div>
      )}

      {mode === 'view' && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink to={`/dashboard/projects/${project.id}/editor`} className="px-4 py-1.5 text-xs">
              Open studio -&gt;
            </ButtonLink>
            <Button variant="outline" className="px-3.5 py-1.5 text-xs" disabled={busy} onClick={() => setMode('rename')}>
              Rename
            </Button>
            <Button variant="outline" className="px-3.5 py-1.5 text-xs" disabled={busy} onClick={onDuplicate}>
              Duplicate
            </Button>
            <Button variant="outline" className="px-3.5 py-1.5 text-xs" disabled={busy} onClick={() => setMode('delete')}>
              Delete
            </Button>
          </div>
          <PublishPanel
            project={project}
            info={publishInfo}
            busy={busy}
            onPublish={onPublish}
            onUnpublish={onUnpublish}
          />
        </>
      )}
    </li>
  )
}

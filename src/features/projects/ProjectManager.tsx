import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Notice'
import { Skeleton } from '../../components/ui/Skeleton'
import { errorMessage } from '../../lib/utils/errors'
import { firstError, projectNameSchema } from '../../lib/validation/forms'
import type { Project, ProjectStatus, TrackingMode } from '../../types/project'
import { listAssets } from '../assets/assetsApi'
import { useAuth } from '../auth/useAuth'
import { STARTER_EXAMPLES, buildSceneFromTemplate } from '../editor/sceneTemplates'
import type { SceneTemplateId } from '../editor/sceneTemplates'
import { seedProjectScene } from '../editor/scenesApi'
import { listPublishInfo, publishProject, unpublishProject } from '../publishing/publishApi'
import type { PublishInfo } from '../publishing/publishApi'
import { CreateProjectModal } from './CreateProjectModal'
import { OnboardingChecklist } from './OnboardingChecklist'
import { buildOnboardingSteps } from './onboardingSteps'
import { ProjectCard } from './ProjectCard'
import {
  acceptPendingInvites,
  createProject,
  deleteProject,
  duplicateProject,
  getWorkspaceId,
  listProjects,
  listWorkspaceAnalytics,
  renameProject,
} from './projectsApi'
import type { ProjectAnalytics } from './projectsApi'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      workspaceId: string
      projects: Project[]
      publish: PublishInfo[]
      analytics: Map<string, ProjectAnalytics>
      assetCount: number
    }

type NoticeState = { tone: 'success' | 'error'; text: string }

export function ProjectManager() {
  const { user } = useAuth()
  const userId = user?.id
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [busy, setBusy] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all')

  useEffect(() => {
    if (!userId) return
    let ignore = false

    async function load(id: string) {
      try {
        await acceptPendingInvites()
        const [workspaceId, projects, publish, assets] = await Promise.all([
          getWorkspaceId(id),
          listProjects(),
          listPublishInfo(),
          listAssets(),
        ])
        const analytics = await listWorkspaceAnalytics(workspaceId)
        if (!ignore) {
          setState({ status: 'ready', workspaceId, projects, publish, analytics, assetCount: assets.length })
        }
      } catch (error) {
        if (!ignore) setState({ status: 'error', message: errorMessage(error) })
      }
    }

    void load(userId)
    return () => {
      ignore = true
    }
  }, [userId])

  function changeProjects(change: (projects: Project[]) => Project[]) {
    setState((previous) =>
      previous.status === 'ready' ? { ...previous, projects: change(previous.projects) } : previous,
    )
  }

  function changePublish(change: (publish: PublishInfo[]) => PublishInfo[]) {
    setState((previous) =>
      previous.status === 'ready' ? { ...previous, publish: change(previous.publish) } : previous,
    )
  }

  async function runAction(action: () => Promise<string>) {
    setBusy(true)
    setNotice(null)
    try {
      setNotice({ tone: 'success', text: await action() })
    } catch (error) {
      setNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  function handleCreate(rawName: string, mode: TrackingMode, templateId: SceneTemplateId) {
    if (state.status !== 'ready') return
    const workspaceId = state.workspaceId
    const parsed = projectNameSchema.safeParse(rawName)
    if (!parsed.success) {
      setNotice({ tone: 'error', text: firstError(parsed.error) })
      return
    }
    const name = parsed.data

    void runAction(async () => {
      const project = await createProject(workspaceId, name, mode)
      const starterScene = buildSceneFromTemplate(templateId, () => crypto.randomUUID())
      await seedProjectScene(project.id, starterScene)
      changeProjects((list) => [project, ...list])
      setCreateOpen(false)
      return `Created "${project.name}".`
    })
  }

  function handleSeedStarterExamples() {
    if (state.status !== 'ready') return
    const workspaceId = state.workspaceId
    const existingNames = new Set(state.projects.map((p) => p.name.toLowerCase()))
    const missing = STARTER_EXAMPLES.filter((ex) => !existingNames.has(ex.name.toLowerCase()))
    if (missing.length === 0) {
      setNotice({ tone: 'success', text: 'All 6 mode starter examples are already in your workspace.' })
      return
    }

    void runAction(async () => {
      const created: Project[] = []
      for (const item of missing) {
        const project = await createProject(workspaceId, item.name, item.mode)
        const starterScene = buildSceneFromTemplate(item.templateId, () => crypto.randomUUID())
        await seedProjectScene(project.id, starterScene)
        created.push(project)
      }
      changeProjects((list) => [...created.reverse(), ...list])
      return `Added ${created.length} interactive starter example${created.length > 1 ? 's' : ''} covering QR, Photo, Geo, SLAM, 360°, and Face.`
    })
  }

  function handleRename(project: Project, rawName: string) {
    const parsed = projectNameSchema.safeParse(rawName)
    if (!parsed.success) {
      setNotice({ tone: 'error', text: firstError(parsed.error) })
      return
    }
    const name = parsed.data
    if (name === project.name) return

    void runAction(async () => {
      const updated = await renameProject(project.id, name)
      changeProjects((list) => list.map((item) => (item.id === updated.id ? updated : item)))
      return `Renamed to "${updated.name}".`
    })
  }

  function handleDuplicate(project: Project) {
    if (state.status !== 'ready') return
    const workspaceId = state.workspaceId

    void runAction(async () => {
      const copy = await duplicateProject(workspaceId, project)
      changeProjects((list) => [copy, ...list])
      return `Created "${copy.name}".`
    })
  }

  function handleDelete(project: Project) {
    void runAction(async () => {
      await deleteProject(project.id)
      changeProjects((list) => list.filter((item) => item.id !== project.id))
      changePublish((list) => list.filter((item) => item.projectId !== project.id))
      return `Deleted "${project.name}".`
    })
  }

  function handlePublish(project: Project) {
    void runAction(async () => {
      const result = await publishProject(project.id)
      changePublish((list) => [
        ...list.filter((item) => item.projectId !== project.id),
        {
          projectId: project.id,
          slug: result.slug,
          status: 'live',
          liveVersion: result.version,
          updatedAt: new Date().toISOString(),
        },
      ])
      changeProjects((list) =>
        list.map((item) => (item.id === project.id ? { ...item, status: 'published' } : item)),
      )
      return `Published "${project.name}" as version ${result.version}.`
    })
  }

  function handleUnpublish(project: Project) {
    void runAction(async () => {
      await unpublishProject(project.id)
      changePublish((list) =>
        list.map((item) => (item.projectId === project.id ? { ...item, status: 'unpublished' } : item)),
      )
      changeProjects((list) =>
        list.map((item) => (item.id === project.id ? { ...item, status: 'draft' } : item)),
      )
      return `Unpublished "${project.name}". Its link no longer works until you publish again.`
    })
  }

  if (state.status === 'loading') {
    return (
      <div role="status" className="space-y-4">
        <span className="sr-only">Loading your projects</span>
        <Skeleton className="h-28" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="space-y-3">
        <Notice tone="error" title="Could not load your projects">
          {state.message}
        </Notice>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    )
  }

  // Everything below this line runs only when the data is ready.
  const visibleProjects = state.projects.filter((project) => {
    const matchesName = project.name.toLowerCase().includes(query.trim().toLowerCase())
    const matchesStatus = statusFilter === 'all' || project.status === statusFilter
    return matchesName && matchesStatus
  })

  const steps = buildOnboardingSteps(state.assetCount, state.projects, state.publish)

  return (
    <div className="space-y-6">
      <OnboardingChecklist steps={steps} />

      <div className="border-flash flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] p-6">
        <div>
          <p className="text-eyebrow">Active projects</p>
          <h2 className="mt-1 text-xl font-medium text-white">Your AR Studio projects</h2>
          <p className="mt-1 text-sm text-[#b2b0b7]">
            Create SLAM, QR code, Photo, Geo GPS, 360°, Face Tracking, and Multi-Scene PRO experiences.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button type="button" variant="outline" disabled={busy} onClick={handleSeedStarterExamples}>
            Load 6 mode examples
          </Button>
          <Button type="button" onClick={() => setCreateOpen(true)}>+ Create a new project</Button>
        </div>
      </div>

      <CreateProjectModal
        open={createOpen}
        busy={busy}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
      />

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <div className="flex flex-wrap gap-3">
        <div className="min-w-[200px] flex-1">
          <label htmlFor="project-search" className="mb-1.5 block text-xs font-medium uppercase tracking-[0.08em] text-[#b2b0b7]">
            Search projects
          </label>
          <input
            id="project-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by title..."
            className="w-full rounded-xl border border-white/15 bg-[#0d0b12] px-3.5 py-2 text-sm text-white placeholder:text-[#6f6d78]"
          />
        </div>
        <div>
          <label htmlFor="project-status" className="mb-1.5 block text-xs font-medium uppercase tracking-[0.08em] text-[#b2b0b7]">
            Status
          </label>
          <select
            id="project-status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | ProjectStatus)}
            className="rounded-xl border border-white/15 bg-[#0d0b12] px-3.5 py-2 text-sm text-white"
          >
            <option value="all">All</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>

      {state.projects.length === 0 ? (
        <p className="border-flash rounded-2xl p-8 text-center text-sm text-[#b2b0b7]">
          You have no projects yet. Create your first experience above.
        </p>
      ) : visibleProjects.length === 0 ? (
        <p className="border-flash rounded-2xl p-8 text-center text-sm text-[#b2b0b7]">
          No projects match your search.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {visibleProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              publishInfo={state.publish.find((item) => item.projectId === project.id)}
              analytics={state.analytics.get(project.id)}
              busy={busy}
              onRename={(name) => handleRename(project, name)}
              onDuplicate={() => handleDuplicate(project)}
              onDelete={() => handleDelete(project)}
              onPublish={() => handlePublish(project)}
              onUnpublish={() => handleUnpublish(project)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
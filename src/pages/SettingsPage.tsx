import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { Skeleton } from '../components/ui/Skeleton'
import { TextField } from '../components/ui/TextField'
import { listAssets } from '../features/assets/assetsApi'
import { formatBytes } from '../features/assets/fileRules'
import { useAuth } from '../features/auth/useAuth'
import { loadWorkspaceSettings, saveWorkspaceSettings } from '../features/settings/settingsApi'
import { errorMessage } from '../lib/utils/errors'

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      workspaceId: string
      workspaceName: string
      displayName: string
      email: string
      assetCount: number
      usedBytes: number
    }

export function SettingsPage() {
  const { user } = useAuth()
  const userId = user?.id
  const userEmail = user?.email ?? ''
  const [state, setState] = useState<State>({ status: 'loading' })
  const [workspaceName, setWorkspaceName] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    if (!userId) return
    let ignore = false

    Promise.all([loadWorkspaceSettings(userId, userEmail), listAssets()])
      .then(([settings, assets]) => {
        if (ignore) return
        const usedBytes = assets.reduce((sum, asset) => sum + asset.sizeBytes, 0)
        setWorkspaceName(settings.workspaceName)
        setDisplayName(settings.displayName)
        setState({
          status: 'ready',
          ...settings,
          assetCount: assets.length,
          usedBytes,
        })
      })
      .catch((error: unknown) => {
        if (!ignore) setState({ status: 'error', message: errorMessage(error) })
      })

    return () => {
      ignore = true
    }
  }, [userId, userEmail])

  if (state.status === 'loading') return <Skeleton className="h-44" />
  if (state.status === 'error') {
    return <Notice tone="error" title="Could not load settings">{state.message}</Notice>
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!userId || state.status !== 'ready') return
    if (!workspaceName.trim()) {
      setNotice({ tone: 'error', text: 'Workspace name cannot be empty.' })
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      await saveWorkspaceSettings(userId, state.workspaceId, displayName, workspaceName)
      setNotice({ tone: 'success', text: 'Settings saved.' })
    } catch (error) {
      setNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-eyebrow">Configuration</p>
        <h1 className="mt-1 text-2xl font-medium text-white">Settings</h1>
        <p className="mt-1 text-sm text-[#b2b0b7]">
          Update your profile, workspace name, and inspect storage usage.
        </p>
      </div>

      <form onSubmit={(event) => void handleSave(event)} className="border-flash max-w-lg space-y-4 rounded-[1.5rem] p-6">
        <TextField id="settings-email" label="Account email" value={state.email} disabled />
        <TextField
          id="settings-display-name"
          label="Display name"
          maxLength={80}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <TextField
          id="settings-workspace-name"
          label="Workspace name"
          maxLength={80}
          value={workspaceName}
          onChange={(event) => setWorkspaceName(event.target.value)}
          required
        />
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Save settings'}
        </Button>
      </form>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <section aria-labelledby="storage-heading" className="border-flash max-w-lg space-y-2 rounded-[1.5rem] p-6 text-sm">
        <h2 id="storage-heading" className="text-lg font-medium text-white">Storage &amp; diagnostics</h2>
        <p className="text-[#b2b0b7]">
          Assets stored: <strong className="text-white">{state.assetCount}</strong> ({formatBytes(state.usedBytes)} total, max 50 MB per file).
        </p>
        <p className="pt-2">
          <Link to="/forgot-password" className="font-medium text-[#dd8bf6] underline">Reset password</Link>
          <span className="text-[#6f6d78]"> · </span>
          <Link to="/diag" className="font-medium text-[#dd8bf6] underline">Device &amp; network check (/diag)</Link>
        </p>
      </section>
    </div>
  )
}

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { Skeleton } from '../components/ui/Skeleton'
import { StatusBadge } from '../components/ui/StatusBadge'
import { TextField } from '../components/ui/TextField'
import { useAuth } from '../features/auth/useAuth'
import { getWorkspaceId } from '../features/projects/projectsApi'
import {
  inviteWorkspaceMember,
  isMigrationMissingError,
  listWorkspaceInvites,
  listWorkspaceMembers,
  removeWorkspaceMember,
  revokeWorkspaceInvite,
  updateWorkspaceMemberRole,
} from '../features/team/teamApi'
import type { InviteRole, WorkspaceInvite, WorkspaceMember } from '../features/team/teamApi'
import { errorMessage } from '../lib/utils/errors'

type LoadState =
  | { status: 'loading' }
  | { status: 'needs-migration' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      workspaceId: string
      members: WorkspaceMember[]
      invites: WorkspaceInvite[]
    }

export function TeamPage() {
  const { user } = useAuth()
  const userId = user?.id
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<InviteRole>('editor')

  async function refresh(workspaceId: string) {
    const [members, invites] = await Promise.all([
      listWorkspaceMembers(workspaceId),
      listWorkspaceInvites(workspaceId),
    ])
    setState({ status: 'ready', workspaceId, members, invites })
  }

  useEffect(() => {
    if (!userId) return
    let ignore = false

    async function load(uid: string) {
      try {
        const workspaceId = await getWorkspaceId(uid)
        const [members, invites] = await Promise.all([
          listWorkspaceMembers(workspaceId),
          listWorkspaceInvites(workspaceId),
        ])
        if (!ignore) setState({ status: 'ready', workspaceId, members, invites })
      } catch (error) {
        if (ignore) return
        const msg = errorMessage(error)
        if (isMigrationMissingError(msg)) setState({ status: 'needs-migration' })
        else setState({ status: 'error', message: msg })
      }
    }

    void load(userId)
    return () => {
      ignore = true
    }
  }, [userId])

  if (state.status === 'loading') return <Skeleton className="h-44" />

  if (state.status === 'needs-migration') {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Team</h1>
        <Notice tone="warning" title="Database update needed">
          Run <code>supabase/migrations/20261208000000_phase7_modes_and_media.sql</code> in your
          Supabase SQL Editor to enable workspace members and invites.
        </Notice>
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <Notice tone="error" title="Could not load team">{state.message}</Notice>
    )
  }

  const me = state.members.find((m) => m.userId === userId)
  const isOwner = me?.role === 'owner'
  const canManage = isOwner || me?.role === 'admin'

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state.status !== 'ready') return
    setBusy(true)
    setNotice(null)
    try {
      const outcome = await inviteWorkspaceMember(state.workspaceId, email, role)
      await refresh(state.workspaceId)
      setEmail('')
      setNotice({
        tone: 'success',
        text: outcome === 'added' ? 'Member added to your workspace.' : 'Invite saved. They will join when they sign in.',
      })
    } catch (error) {
      setNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  async function handleRoleChange(memberId: string, nextRole: InviteRole) {
    if (state.status !== 'ready') return
    setBusy(true)
    setNotice(null)
    try {
      await updateWorkspaceMemberRole(state.workspaceId, memberId, nextRole)
      await refresh(state.workspaceId)
      setNotice({ tone: 'success', text: 'Role updated.' })
    } catch (error) {
      setNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (state.status !== 'ready') return
    setBusy(true)
    setNotice(null)
    try {
      await removeWorkspaceMember(state.workspaceId, memberId)
      await refresh(state.workspaceId)
      setNotice({ tone: 'success', text: 'Member removed.' })
    } catch (error) {
      setNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    if (state.status !== 'ready') return
    setBusy(true)
    setNotice(null)
    try {
      await revokeWorkspaceInvite(inviteId)
      await refresh(state.workspaceId)
      setNotice({ tone: 'success', text: 'Invite cancelled.' })
    } catch (error) {
      setNotice({ tone: 'error', text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-eyebrow">Workspace access</p>
        <h1 className="mt-1 text-2xl font-medium text-white">Team &amp; roles</h1>
        <p className="mt-1 text-sm text-[#b2b0b7]">
          Manage who can view, edit, and publish AR projects in this workspace.
        </p>
      </div>

      {canManage && (
        <form
          onSubmit={(event) => void handleInvite(event)}
          className="border-flash grid gap-3 rounded-[1.5rem] p-5 sm:grid-cols-[1fr_160px_auto] sm:items-end"
        >
          <TextField
            id="invite-email"
            type="email"
            label="Invite teammate by email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="teammate@example.com"
            required
          />
          <div>
            <label htmlFor="invite-role" className="mb-1.5 block text-xs font-medium uppercase tracking-[0.08em] text-[#b2b0b7]">
              Role
            </label>
            <select
              id="invite-role"
              value={role}
              onChange={(event) => setRole(event.target.value as InviteRole)}
              className="w-full rounded-xl border border-white/15 bg-[#0d0b12] px-3 py-2.5 text-sm text-white"
            >
              {isOwner && <option value="admin">Admin</option>}
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <Button type="submit" disabled={busy}>Send invite</Button>
        </form>
      )}

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <section aria-labelledby="members-heading" className="border-flash rounded-[1.5rem] p-5">
        <h2 id="members-heading" className="text-lg font-medium text-white">Members ({state.members.length})</h2>
        <ul className="mt-3 divide-y divide-white/10">
          {state.members.map((member) => (
            <li key={member.userId} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <p className="font-medium text-white">{member.displayName || member.email || 'Member'}</p>
                {member.email && <p className="text-xs text-[#b2b0b7]">{member.email}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isOwner && member.role !== 'owner' ? (
                  <select
                    aria-label={`Role for ${member.email ?? member.userId}`}
                    value={member.role}
                    disabled={busy}
                    onChange={(event) => void handleRoleChange(member.userId, event.target.value as InviteRole)}
                    className="rounded-lg border border-white/15 bg-[#0d0b12] px-2.5 py-1 text-xs text-white"
                  >
                    <option value="admin">admin</option>
                    <option value="editor">editor</option>
                    <option value="viewer">viewer</option>
                  </select>
                ) : (
                  <StatusBadge tone="info" label={member.role} />
                )}
                {canManage && member.role !== 'owner' && (isOwner || member.role !== 'admin') && (
                  <Button
                    variant="outline"
                    className="px-3 py-1 text-xs"
                    disabled={busy}
                    onClick={() => void handleRemoveMember(member.userId)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {canManage && state.invites.length > 0 && (
        <section aria-labelledby="invites-heading" className="border-flash rounded-[1.5rem] p-5">
          <h2 id="invites-heading" className="text-lg font-medium text-white">Pending invites ({state.invites.length})</h2>
          <ul className="mt-3 divide-y divide-white/10">
            {state.invites.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="font-medium text-white">{invite.email}</p>
                  <p className="text-xs text-[#b2b0b7]">Role: {invite.role}</p>
                </div>
                <Button
                  variant="outline"
                  className="px-3 py-1 text-xs"
                  disabled={busy}
                  onClick={() => void handleRevokeInvite(invite.id)}
                >
                  Cancel invite
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

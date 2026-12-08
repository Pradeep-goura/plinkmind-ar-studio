import { z } from 'zod'
import { supabase } from '../../lib/supabase/client'

export type MemberRole = 'owner' | 'admin' | 'editor' | 'viewer'
export type InviteRole = 'admin' | 'editor' | 'viewer'

export type WorkspaceMember = {
  userId: string
  role: MemberRole
  displayName: string | null
  email: string | null
  createdAt: string
}

export type WorkspaceInvite = {
  id: string
  email: string
  role: InviteRole
  createdAt: string
}

const memberSchema = z.object({
  userId: z.string(),
  role: z.enum(['owner', 'admin', 'editor', 'viewer']),
  displayName: z.string().nullable(),
  email: z.string().nullable(),
  createdAt: z.string(),
})

const inviteSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: z.enum(['admin', 'editor', 'viewer']),
  createdAt: z.string(),
})

export function isMigrationMissingError(message: string): boolean {
  const lower = message.toLowerCase()
  return lower.includes('could not find the function') || lower.includes('does not exist')
}

export async function listWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
  const { data, error } = await supabase.rpc('list_workspace_members', { p_workspace_id: workspaceId })
  if (error) throw new Error(error.message)
  return z.array(memberSchema).parse(data ?? [])
}

export async function listWorkspaceInvites(workspaceId: string): Promise<WorkspaceInvite[]> {
  const { data, error } = await supabase.rpc('list_workspace_invites', { p_workspace_id: workspaceId })
  if (error) {
    if (error.code === '42501') return []
    throw new Error(error.message)
  }
  return z.array(inviteSchema).parse(data ?? [])
}

export async function inviteWorkspaceMember(
  workspaceId: string,
  email: string,
  role: InviteRole,
): Promise<'added' | 'invited'> {
  const { data, error } = await supabase.rpc('invite_workspace_member', {
    p_workspace_id: workspaceId,
    p_email: email,
    p_role: role,
  })
  if (error) throw new Error(error.message)
  const parsed = z.object({ status: z.enum(['added', 'invited']) }).parse(data)
  return parsed.status
}

export async function updateWorkspaceMemberRole(
  workspaceId: string,
  userId: string,
  role: InviteRole,
): Promise<void> {
  const { error } = await supabase.rpc('update_workspace_member_role', {
    p_workspace_id: workspaceId,
    p_user_id: userId,
    p_role: role,
  })
  if (error) throw new Error(error.message)
}

export async function removeWorkspaceMember(workspaceId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('remove_workspace_member', {
    p_workspace_id: workspaceId,
    p_user_id: userId,
  })
  if (error) throw new Error(error.message)
}

export async function revokeWorkspaceInvite(inviteId: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_workspace_invite', { p_invite_id: inviteId })
  if (error) throw new Error(error.message)
}

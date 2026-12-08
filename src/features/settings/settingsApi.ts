import { supabase } from '../../lib/supabase/client'

export type WorkspaceSettingsData = {
  workspaceId: string
  workspaceName: string
  displayName: string
  email: string
}

export async function loadWorkspaceSettings(userId: string, email: string): Promise<WorkspaceSettingsData> {
  const [{ data: memberRows, error: memberError }, { data: profile, error: profileError }] = await Promise.all([
    supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(1),
    supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle(),
  ])
  if (memberError) throw new Error(memberError.message)
  if (profileError) throw new Error(profileError.message)

  const workspaceId = memberRows?.[0]?.workspace_id
  if (typeof workspaceId !== 'string') throw new Error('No workspace found.')

  const { data: workspace, error: wsError } = await supabase
    .from('workspaces')
    .select('name')
    .eq('id', workspaceId)
    .single()
  if (wsError) throw new Error(wsError.message)

  return {
    workspaceId,
    workspaceName: workspace.name,
    displayName: profile?.display_name ?? '',
    email,
  }
}

export async function saveWorkspaceSettings(
  userId: string,
  workspaceId: string,
  displayName: string,
  workspaceName: string,
): Promise<void> {
  const [{ error: pErr }, { error: wErr }] = await Promise.all([
    supabase.from('profiles').update({ display_name: displayName.trim() || null }).eq('id', userId),
    supabase.from('workspaces').update({ name: workspaceName.trim() }).eq('id', workspaceId),
  ])
  if (pErr) throw new Error(pErr.message)
  if (wErr) throw new Error(wErr.message)
}

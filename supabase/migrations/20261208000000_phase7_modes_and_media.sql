-- Plinkmind AR Studio - Phase 7: multi-mode AR, image/video scene objects,
-- publish-time numeric validation, workspace team management, and analytics.
-- Run once in Supabase Dashboard > SQL Editor.

-- ============ STORAGE & ASSETS (add video) ============

update storage.buckets
set allowed_mime_types = array[
  'model/gltf-binary',
  'audio/mpeg',
  'audio/ogg',
  'image/png',
  'image/jpeg',
  'image/webp',
  'video/mp4',
  'video/webm'
]
where id = 'project-assets';

alter table public.assets drop constraint if exists assets_kind_check;
alter table public.assets
  add constraint assets_kind_check check (kind in ('model', 'audio', 'image', 'video'));

create or replace function public.register_asset(
  p_asset_id uuid,
  p_workspace_id uuid,
  p_kind text,
  p_original_name text,
  p_storage_path text
)
returns public.assets
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_meta jsonb;
  v_size bigint;
  v_mime text;
  v_row public.assets;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  if not private.has_workspace_role(p_workspace_id, array['owner', 'admin', 'editor']) then
    raise exception 'You cannot add assets to this workspace' using errcode = '42501';
  end if;

  if p_kind not in ('model', 'audio', 'image', 'video') then
    raise exception 'Invalid asset kind';
  end if;

  if p_storage_path !~ ('^' || p_workspace_id::text || '/' || p_asset_id::text || '\.(glb|mp3|ogg|png|jpg|webp|mp4|webm)$') then
    raise exception 'Invalid storage path';
  end if;

  select o.metadata into v_meta
  from storage.objects o
  where o.bucket_id = 'project-assets' and o.name = p_storage_path;

  if v_meta is null then
    raise exception 'The uploaded file was not found in storage';
  end if;

  v_size := (v_meta ->> 'size')::bigint;
  v_mime := v_meta ->> 'mimetype';

  if not (
    (p_kind = 'model' and v_mime = 'model/gltf-binary')
    or (p_kind = 'audio' and v_mime in ('audio/mpeg', 'audio/ogg'))
    or (p_kind = 'image' and v_mime in ('image/png', 'image/jpeg', 'image/webp'))
    or (p_kind = 'video' and v_mime in ('video/mp4', 'video/webm'))
  ) then
    raise exception 'File type does not match the asset kind';
  end if;

  insert into public.assets (id, workspace_id, uploaded_by, kind, original_name, storage_path, mime_type, size_bytes)
  values (p_asset_id, p_workspace_id, v_user, p_kind, left(btrim(p_original_name), 200), p_storage_path, v_mime, v_size)
  returning * into v_row;

  return v_row;
end;
$$;

-- ============ TRACKING MODES & PUBLISHED ASSETS ============

alter table public.projects drop constraint if exists projects_tracking_mode_check;
alter table public.projects
  add constraint projects_tracking_mode_check
  check (tracking_mode in ('surface', 'image', 'qr', 'ar360', 'face', 'geo'));

alter table public.published_versions drop constraint if exists published_versions_tracking_mode_check;
alter table public.published_versions
  add constraint published_versions_tracking_mode_check
  check (tracking_mode in ('surface', 'image', 'qr', 'ar360', 'face', 'geo'));

alter table public.published_assets drop constraint if exists published_assets_kind_check;
alter table public.published_assets
  add constraint published_assets_kind_check
  check (kind in ('model', 'audio', 'image', 'video'));

-- ============ VALIDATION HELPER FOR PUBLISH ============

create or replace function private.valid_vec3(v jsonb, p_min double precision, p_max double precision)
returns boolean
language sql
immutable
as $$
  select jsonb_typeof(v) = 'array'
    and jsonb_array_length(v) = 3
    and (v ->> 0)::double precision between p_min and p_max
    and (v ->> 1)::double precision between p_min and p_max
    and (v ->> 2)::double precision between p_min and p_max;
$$;

revoke all on function private.valid_vec3(jsonb, double precision, double precision) from public, anon, authenticated;

-- ============ PUBLISH (all 5 active modes + media + numeric range check) ============

create or replace function public.publish_project(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_project public.projects;
  v_scene public.scenes;
  v_experience public.published_experiences;
  v_objects jsonb;
  v_object jsonb;
  v_asset public.assets;
  v_asset_id uuid;
  v_target_id uuid;
  v_panorama_id uuid;
  v_asset_ids uuid[] := '{}';
  v_visible_visuals int := 0;
  v_slug text;
  v_version int;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  if not private.has_project_role(p_project_id, array['owner', 'admin', 'editor']) then
    raise exception 'You cannot publish this project' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_project_id::text));

  select * into v_project from public.projects where id = p_project_id;
  if not found then
    raise exception 'Project not found';
  end if;

  if v_project.tracking_mode not in ('surface', 'image', 'qr', 'ar360', 'face', 'geo') then
    raise exception 'Unsupported tracking mode';
  end if;

  select * into v_scene from public.scenes where project_id = p_project_id;
  if not found then
    raise exception 'This project has no scene yet. Open the editor and add content first';
  end if;
  if v_scene.schema_version <> 1 then
    raise exception 'Unsupported scene version';
  end if;

  if v_project.tracking_mode = 'image' then
    if coalesce(v_scene.data ->> 'targetAssetId', '') = '' then
      raise exception 'Choose a target image in the editor before publishing a Photo recognition project';
    end if;
    begin
      v_target_id := (v_scene.data ->> 'targetAssetId')::uuid;
    exception when others then
      raise exception 'The target image reference is not valid';
    end;
    select * into v_asset
    from public.assets
    where id = v_target_id and workspace_id = v_project.workspace_id and kind = 'image';
    if not found then
      raise exception 'The selected target image was not found in this workspace';
    end if;
    v_asset_ids := array_append(v_asset_ids, v_target_id);
  end if;

  if v_project.tracking_mode = 'ar360' and coalesce(v_scene.data ->> 'panoramaAssetId', '') <> '' then
    begin
      v_panorama_id := (v_scene.data ->> 'panoramaAssetId')::uuid;
    exception when others then
      raise exception 'The 360° panorama asset reference is not valid';
    end;
    select * into v_asset
    from public.assets
    where id = v_panorama_id and workspace_id = v_project.workspace_id and kind in ('image', 'video');
    if not found then
      raise exception 'The selected 360° panorama asset was not found in this workspace';
    end if;
    v_asset_ids := array_append(v_asset_ids, v_panorama_id);
  end if;

  v_objects := v_scene.data -> 'objects';
  if jsonb_typeof(v_objects) is distinct from 'array'
     or jsonb_array_length(v_objects) < 1
     or jsonb_array_length(v_objects) > 200 then
    raise exception 'The scene must contain between 1 and 200 objects';
  end if;

  for v_object in
    select value from jsonb_array_elements(v_objects)
    union all
    select obj.value
    from jsonb_array_elements(
      case when jsonb_typeof(v_scene.data -> 'scenes') = 'array' then v_scene.data -> 'scenes' else '[]'::jsonb end
    ) sub,
    lateral jsonb_array_elements(
      case when jsonb_typeof(sub.value -> 'objects') = 'array' then sub.value -> 'objects' else '[]'::jsonb end
    ) obj
  loop
    if jsonb_typeof(v_object) is distinct from 'object'
       or coalesce(v_object ->> 'type', '') not in ('model', 'audio', 'image', 'video', 'shape', 'text', 'particles') then
      raise exception 'The scene contains an unsupported object';
    end if;

    if (v_object ->> 'type') in ('shape', 'text', 'particles') then
      if not private.valid_vec3(v_object -> 'position', -10000, 10000)
         or not private.valid_vec3(v_object -> 'rotation', -3600, 3600)
         or not private.valid_vec3(v_object -> 'scale', 0.001, 1000) then
        raise exception 'An object in the scene has out-of-range transform values';
      end if;
      if (v_object -> 'opacity') is not null
         and ((v_object ->> 'opacity')::double precision < 0 or (v_object ->> 'opacity')::double precision > 1) then
        raise exception 'Opacity must be between 0 and 1';
      end if;
      if (v_object -> 'visible') = 'true'::jsonb then
        v_visible_visuals := v_visible_visuals + 1;
      end if;
      continue;
    end if;

    begin
      v_asset_id := (v_object ->> 'assetId')::uuid;
    exception when others then
      raise exception 'The scene contains an invalid asset reference';
    end;

    select * into v_asset
    from public.assets
    where id = v_asset_id and workspace_id = v_project.workspace_id;
    if not found then
      raise exception 'The scene uses an asset that no longer exists (%)',
        coalesce(v_object ->> 'name', 'unnamed object');
    end if;

    if v_asset.kind <> (v_object ->> 'type') then
      raise exception 'An object in the scene uses an asset of the wrong type';
    end if;

    if (v_object ->> 'type') in ('model', 'image', 'video') then
      if not private.valid_vec3(v_object -> 'position', -10000, 10000)
         or not private.valid_vec3(v_object -> 'rotation', -3600, 3600)
         or not private.valid_vec3(v_object -> 'scale', 0.001, 1000) then
        raise exception 'An object in the scene has out-of-range transform values';
      end if;
      if (v_object -> 'opacity') is not null
         and ((v_object ->> 'opacity')::double precision < 0 or (v_object ->> 'opacity')::double precision > 1) then
        raise exception 'Opacity must be between 0 and 1';
      end if;
      if (v_object -> 'visible') = 'true'::jsonb then
        v_visible_visuals := v_visible_visuals + 1;
      end if;
    else
      if (v_object ->> 'volume')::double precision < 0 or (v_object ->> 'volume')::double precision > 1 then
        raise exception 'Audio volume must be between 0 and 1';
      end if;
    end if;

    v_asset_ids := array_append(v_asset_ids, v_asset_id);
  end loop;

  if v_visible_visuals = 0 then
    raise exception 'Add at least one visible 3D model, shape, text, image, or video before publishing';
  end if;

  select * into v_experience from public.published_experiences where project_id = p_project_id;
  if not found then
    loop
      v_slug := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
      exit when not exists (select 1 from public.published_experiences where slug = v_slug);
    end loop;

    insert into public.published_experiences (project_id, slug, status, live_version, published_by)
    values (p_project_id, v_slug, 'live', 0, v_user)
    returning * into v_experience;
  end if;

  select coalesce(max(version), 0) + 1 into v_version
  from public.published_versions
  where experience_id = v_experience.id;

  insert into public.published_versions
    (experience_id, version, title, tracking_mode, schema_version, scene, published_by)
  values
    (v_experience.id, v_version, v_project.name, v_project.tracking_mode,
     v_scene.schema_version, v_scene.data, v_user);

  insert into public.published_assets (experience_id, version, asset_id, storage_path, kind, size_bytes)
  select v_experience.id, v_version, a.id, a.storage_path, a.kind, a.size_bytes
  from public.assets a
  where a.id = any (v_asset_ids);

  update public.published_experiences
  set status = 'live', live_version = v_version, published_by = v_user
  where id = v_experience.id;

  update public.projects set status = 'published' where id = p_project_id;

  return jsonb_build_object('slug', v_experience.slug, 'version', v_version);
end;
$$;

-- ============ TEAM & WORKSPACE MANAGEMENT ============

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (char_length(btrim(email)) between 3 and 254),
  role text not null check (role in ('admin', 'editor', 'viewer')),
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (workspace_id, email)
);

alter table public.workspace_invites enable row level security;
revoke all on public.workspace_invites from anon, authenticated;

create or replace function public.list_workspace_members(p_workspace_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_workspace_member(p_workspace_id) then
    raise exception 'You are not a member of this workspace' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'userId', m.user_id,
      'role', m.role,
      'displayName', p.display_name,
      'email', u.email,
      'createdAt', m.created_at
    ) order by m.created_at asc)
    from public.workspace_members m
    left join public.profiles p on p.id = m.user_id
    left join auth.users u on u.id = m.user_id
    where m.workspace_id = p_workspace_id
  ), '[]'::jsonb);
end;
$$;

create or replace function public.list_workspace_invites(p_workspace_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.has_workspace_role(p_workspace_id, array['owner', 'admin']) then
    raise exception 'Only owners or admins can view invites' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', i.id,
      'email', i.email,
      'role', i.role,
      'createdAt', i.created_at
    ) order by i.created_at desc)
    from public.workspace_invites i
    where i.workspace_id = p_workspace_id
  ), '[]'::jsonb);
end;
$$;

create or replace function public.invite_workspace_member(
  p_workspace_id uuid,
  p_email text,
  p_role text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_email text := lower(btrim(p_email));
  v_target_user uuid;
begin
  if v_caller is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.has_workspace_role(p_workspace_id, array['owner', 'admin']) then
    raise exception 'Only owners or admins can invite members' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'editor', 'viewer') then
    raise exception 'Invalid role';
  end if;
  if p_role = 'admin' and not private.has_workspace_role(p_workspace_id, array['owner']) then
    raise exception 'Only the workspace owner can add admins' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address';
  end if;

  select id into v_target_user
  from auth.users
  where lower(email) = v_email
  limit 1;

  if v_target_user is not null then
    insert into public.workspace_members (workspace_id, user_id, role)
    values (p_workspace_id, v_target_user, p_role)
    on conflict (workspace_id, user_id) do nothing;
    return jsonb_build_object('status', 'added');
  end if;

  insert into public.workspace_invites (workspace_id, email, role, invited_by)
  values (p_workspace_id, v_email, p_role, v_caller)
  on conflict (workspace_id, email) do update
    set role = excluded.role, invited_by = excluded.invited_by, created_at = now();

  return jsonb_build_object('status', 'invited');
end;
$$;

create or replace function public.accept_my_workspace_invites()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_count int := 0;
begin
  if v_user is null then
    return 0;
  end if;

  select lower(email) into v_email from auth.users where id = v_user;
  if v_email is null then
    return 0;
  end if;

  with moved as (
    delete from public.workspace_invites
    where lower(email) = v_email
    returning workspace_id, role
  )
  insert into public.workspace_members (workspace_id, user_id, role)
  select workspace_id, v_user, role from moved
  on conflict (workspace_id, user_id) do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

create or replace function public.update_workspace_member_role(
  p_workspace_id uuid,
  p_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target_role text;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.has_workspace_role(p_workspace_id, array['owner']) then
    raise exception 'Only the workspace owner can change roles' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'editor', 'viewer') then
    raise exception 'Invalid role';
  end if;

  select role into v_target_role
  from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id;

  if not found or v_target_role = 'owner' then
    raise exception 'Cannot change the workspace owner role';
  end if;

  update public.workspace_members
  set role = p_role
  where workspace_id = p_workspace_id and user_id = p_user_id;
end;
$$;

create or replace function public.remove_workspace_member(
  p_workspace_id uuid,
  p_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target_role text;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.has_workspace_role(p_workspace_id, array['owner', 'admin']) then
    raise exception 'Only owners or admins can remove members' using errcode = '42501';
  end if;

  select role into v_target_role
  from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id;

  if not found or v_target_role = 'owner' then
    raise exception 'Cannot remove the workspace owner';
  end if;
  if v_target_role = 'admin' and not private.has_workspace_role(p_workspace_id, array['owner']) then
    raise exception 'Only the workspace owner can remove an admin' using errcode = '42501';
  end if;

  delete from public.workspace_members
  where workspace_id = p_workspace_id and user_id = p_user_id;
end;
$$;

create or replace function public.revoke_workspace_invite(p_invite_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_workspace_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;

  select workspace_id into v_workspace_id
  from public.workspace_invites
  where id = p_invite_id;

  if not found or not private.has_workspace_role(v_workspace_id, array['owner', 'admin']) then
    raise exception 'You cannot revoke this invite' using errcode = '42501';
  end if;

  delete from public.workspace_invites where id = p_invite_id;
end;
$$;

revoke all on function public.list_workspace_members(uuid) from public, anon;
revoke all on function public.list_workspace_invites(uuid) from public, anon;
revoke all on function public.invite_workspace_member(uuid, text, text) from public, anon;
revoke all on function public.accept_my_workspace_invites() from public, anon;
revoke all on function public.update_workspace_member_role(uuid, uuid, text) from public, anon;
revoke all on function public.remove_workspace_member(uuid, uuid) from public, anon;
revoke all on function public.revoke_workspace_invite(uuid) from public, anon;

grant execute on function public.list_workspace_members(uuid) to authenticated;
grant execute on function public.list_workspace_invites(uuid) to authenticated;
grant execute on function public.invite_workspace_member(uuid, text, text) to authenticated;
grant execute on function public.accept_my_workspace_invites() to authenticated;
grant execute on function public.update_workspace_member_role(uuid, uuid, text) to authenticated;
grant execute on function public.remove_workspace_member(uuid, uuid) to authenticated;
grant execute on function public.revoke_workspace_invite(uuid) to authenticated;

-- ============ PRIVACY-CONSCIOUS ANALYTICS ============

create table if not exists public.experience_events (
  id bigint generated always as identity primary key,
  experience_id uuid not null references public.published_experiences (id) on delete cascade,
  event_type text not null check (event_type in ('view', 'ar_start', 'target_found')),
  created_at timestamptz not null default now()
);
create index if not exists experience_events_exp_idx on public.experience_events (experience_id, event_type);

alter table public.experience_events enable row level security;
revoke all on public.experience_events from anon, authenticated;

create or replace function public.record_experience_event(p_slug text, p_event text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exp_id uuid;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9]{8,32}$' then
    return;
  end if;
  if p_event not in ('view', 'ar_start', 'target_found') then
    return;
  end if;

  select id into v_exp_id
  from public.published_experiences
  where slug = p_slug and status = 'live';

  if v_exp_id is not null then
    insert into public.experience_events (experience_id, event_type)
    values (v_exp_id, p_event);
  end if;
end;
$$;

create or replace function public.get_workspace_analytics(p_workspace_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if not private.is_workspace_member(p_workspace_id) then
    raise exception 'You are not a member of this workspace' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'projectId', p.id,
      'views', count(*) filter (where ev.event_type = 'view'),
      'arStarts', count(*) filter (where ev.event_type = 'ar_start'),
      'targetFounds', count(*) filter (where ev.event_type = 'target_found')
    ))
    from public.projects p
    join public.published_experiences pe on pe.project_id = p.id
    left join public.experience_events ev on ev.experience_id = pe.id
    where p.workspace_id = p_workspace_id
    group by p.id
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.record_experience_event(text, text) from public;
grant execute on function public.record_experience_event(text, text) to anon, authenticated;
revoke all on function public.get_workspace_analytics(uuid) from public, anon;
grant execute on function public.get_workspace_analytics(uuid) to authenticated;

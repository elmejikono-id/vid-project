-- Short Video Automation: initial schema
-- Apply with Supabase SQL Editor or Supabase CLI.
-- Source video objects are private and are deleted only by the trusted server-side cleanup worker.

create extension if not exists pgcrypto;

create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null check (platform in ('youtube', 'tiktok', 'instagram', 'facebook')),
  channel_type text not null check (channel_type in ('video_ai', 'video_clippers')),
  display_name text not null,
  platform_account_id text,
  platform_username text,
  status text not null default 'pending' check (status in ('pending', 'connected', 'expired', 'revoked', 'error', 'disabled')),
  granted_scopes text[] not null default '{}',
  account_metadata jsonb not null default '{}'::jsonb,
  last_error text,
  connected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists social_accounts_user_platform_idx
  on public.social_accounts(user_id, platform, channel_type);

-- OAuth credentials are isolated from user-readable account metadata.
-- Only trusted server-side code using the service role may access this table.
create table if not exists public.social_account_secrets (
  social_account_id uuid primary key references public.social_accounts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  access_token_encrypted text not null,
  refresh_token_encrypted text,
  token_expires_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.social_account_secrets enable row level security;
-- Intentionally no authenticated-user policies on social_account_secrets.

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel_type text not null check (channel_type in ('video_ai', 'video_clippers')),
  title text not null,
  original_filename text not null,
  storage_bucket text not null default 'source-videos',
  storage_path text not null,
  mime_type text not null default 'video/mp4',
  size_bytes bigint,
  duration_seconds numeric(10,2),
  status text not null default 'draft' check (status in ('draft', 'ready', 'scheduled', 'publishing', 'published', 'partial', 'failed', 'cleanup_pending', 'source_deleted')),
  cleanup_after timestamptz,
  source_deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(storage_bucket, storage_path)
);

create index if not exists videos_user_created_idx
  on public.videos(user_id, created_at desc);

create table if not exists public.video_destinations (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  social_account_id uuid not null references public.social_accounts(id) on delete restrict,
  title text,
  caption text not null default '',
  hashtags text[] not null default '{}',
  scheduled_at timestamptz,
  status text not null default 'queued' check (status in ('draft', 'queued', 'processing', 'published', 'failed', 'cancelled')),
  attempt_count integer not null default 0,
  next_attempt_at timestamptz,
  locked_at timestamptz,
  external_post_id text,
  external_post_url text,
  published_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(video_id, social_account_id)
);

create index if not exists destinations_due_idx
  on public.video_destinations(status, scheduled_at, next_attempt_at);

create index if not exists destinations_video_idx
  on public.video_destinations(video_id);

create table if not exists public.publish_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_destination_id uuid not null references public.video_destinations(id) on delete cascade,
  attempt_number integer not null,
  outcome text not null check (outcome in ('started', 'succeeded', 'failed')),
  message text,
  response_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists publish_logs_destination_idx
  on public.publish_logs(video_destination_id, created_at desc);

create table if not exists public.app_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  automatic_cleanup_enabled boolean not null default true,
  cleanup_delay_hours integer not null default 24 check (cleanup_delay_hours between 1 and 720),
  delete_only_after_all_destinations_published boolean not null default true,
  failed_video_retention_days integer not null default 7 check (failed_video_retention_days between 1 and 90),
  timezone text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at current on modified rows.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_social_accounts_updated_at on public.social_accounts;
create trigger set_social_accounts_updated_at before update on public.social_accounts
for each row execute function public.set_updated_at();

drop trigger if exists set_videos_updated_at on public.videos;
create trigger set_videos_updated_at before update on public.videos
for each row execute function public.set_updated_at();

drop trigger if exists set_video_destinations_updated_at on public.video_destinations;
create trigger set_video_destinations_updated_at before update on public.video_destinations
for each row execute function public.set_updated_at();

drop trigger if exists set_app_settings_updated_at on public.app_settings;
create trigger set_app_settings_updated_at before update on public.app_settings
for each row execute function public.set_updated_at();

-- Enable row-level security. All user-facing rows are scoped to their owner.
alter table public.social_accounts enable row level security;
alter table public.videos enable row level security;
alter table public.video_destinations enable row level security;
alter table public.publish_logs enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "Users manage their social accounts" on public.social_accounts;
create policy "Users manage their social accounts"
on public.social_accounts for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their videos" on public.videos;
create policy "Users manage their videos"
on public.videos for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their destinations" on public.video_destinations;
create policy "Users manage their destinations"
on public.video_destinations for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users read their publish logs" on public.publish_logs;
create policy "Users read their publish logs"
on public.publish_logs for select
using (auth.uid() = user_id);

drop policy if exists "Users read and update their app settings" on public.app_settings;
create policy "Users read and update their app settings"
on public.app_settings for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Private source-video bucket. Storage objects are addressed as:
-- <auth.uid>/<video_id>/<filename>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('source-videos', 'source-videos', false, 524288000, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users upload their own source videos" on storage.objects;
create policy "Users upload their own source videos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'source-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users read their own source videos" on storage.objects;
create policy "Users read their own source videos"
on storage.objects for select to authenticated
using (
  bucket_id = 'source-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users delete their own source videos" on storage.objects;
create policy "Users delete their own source videos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'source-videos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- NOTE: OAuth credentials are isolated in social_account_secrets and must be encrypted by server code.
-- Never store raw access or refresh tokens in the database.
-- Automatic cleanup is performed by a trusted server-side worker only after
-- every selected destination is confirmed published and cleanup_after has elapsed.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  created_at timestamptz not null default now()
);

create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  platform text not null check (platform in ('tiktok', 'instagram', 'youtube', 'facebook')),
  account_name text not null,
  account_external_id text not null,
  access_token_enc text not null,
  refresh_token_enc text,
  token_expires_at timestamptz,
  scopes text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, platform, account_external_id)
);

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  storage_key text not null,
  public_url text not null,
  type text not null check (type in ('video', 'image')),
  mime_type text not null,
  width integer,
  height integer,
  duration_s integer,
  size_bytes bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content_format text not null check (content_format in ('short_video', 'video', 'single_image', 'carousel', 'story', 'text', 'link')),
  caption_base text not null default '',
  scheduled_at timestamptz,
  status text not null default 'queued' check (status in ('queued', 'scheduled', 'publishing', 'published', 'failed', 'cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  media_asset_id uuid not null references public.media_assets(id) on delete cascade,
  sort_order integer not null default 0,
  role text not null default 'primary'
);

create table if not exists public.post_targets (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  platform text not null check (platform in ('tiktok', 'instagram', 'youtube', 'facebook')),
  social_account_id uuid references public.social_accounts(id) on delete set null,
  status text not null default 'queued' check (status in ('queued', 'scheduled', 'publishing', 'published', 'failed', 'cancelled')),
  platform_post_id text,
  error_message text,
  options_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_user_created on public.posts(user_id, created_at desc);
create index if not exists idx_post_targets_post on public.post_targets(post_id);
create index if not exists idx_post_targets_status on public.post_targets(status);

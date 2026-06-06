-- Phase 8: Push tokens and in-app notifications

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  token text not null,
  platform text not null default 'unknown',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_tokens_unique unique (profile_id, token)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_push_tokens_profile on public.push_tokens(profile_id) where is_active = true;
create index if not exists idx_notifications_profile on public.notifications(profile_id, is_read, created_at desc);

-- updated_at trigger for push_tokens
create trigger set_push_tokens_updated_at
  before update on public.push_tokens
  for each row
  execute function public.set_updated_at();

-- RLS
alter table public.push_tokens enable row level security;
alter table public.notifications enable row level security;

create policy "push_tokens managed by own profile"
on public.push_tokens
for all
to authenticated
using (profile_id = auth.uid())
with check (profile_id = auth.uid());

create policy "push_tokens managed by admin"
on public.push_tokens
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "notifications managed by own profile"
on public.notifications
for all
to authenticated
using (profile_id = auth.uid())
with check (profile_id = auth.uid());

create policy "notifications managed by admin"
on public.notifications
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

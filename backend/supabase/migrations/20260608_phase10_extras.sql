-- Home visits planning for HEWs

create table if not exists public.home_visits (
  id uuid primary key default gen_random_uuid(),
  hew_profile_id uuid not null references public.hew_profiles(profile_id) on delete cascade,
  child_id uuid references public.children(id) on delete set null,
  household_id uuid references public.households(id) on delete set null,
  scheduled_for date not null,
  visit_purpose text not null,
  status text not null default 'planned' check (status in ('planned', 'completed', 'missed', 'cancelled')),
  notes text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_home_visits_hew on public.home_visits(hew_profile_id, scheduled_for);
create index if not exists idx_home_visits_child on public.home_visits(child_id);
create index if not exists idx_home_visits_status on public.home_visits(status);

create trigger set_home_visits_updated_at
  before update on public.home_visits
  for each row
  execute function public.set_updated_at();

alter table public.home_visits enable row level security;

create policy "home_visits readable by hew or admin"
on public.home_visits
for select
to authenticated
using (
  public.is_admin()
  or hew_profile_id = auth.uid()
);

create policy "home_visits managed by hew or admin"
on public.home_visits
for all
to authenticated
using (
  public.is_admin()
  or hew_profile_id = auth.uid()
)
with check (
  public.is_admin()
  or hew_profile_id = auth.uid()
);

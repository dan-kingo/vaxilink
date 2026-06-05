-- VaxiLink MVP initial schema for Supabase
-- Clean geography hierarchy, user profiles, HEW/caregiver assignment, children,
-- immunization records, reminders, clinics, educational content, and feedback.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create type public.user_role as enum ('caregiver', 'hew', 'admin');
create type public.child_sex as enum ('male', 'female', 'other');
create type public.reminder_status as enum ('pending', 'sent', 'failed', 'cancelled');
create type public.reminder_channel as enum ('push', 'sms', 'email');
create type public.feedback_status as enum ('open', 'in_review', 'resolved', 'dismissed');
create type public.follow_up_status as enum ('planned', 'completed', 'missed', 'cancelled');
create type public.content_audience as enum ('caregiver', 'hew', 'admin', 'all');
create type public.record_source as enum ('offline', 'web', 'sync');

create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  name text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.zones (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.regions(id) on delete cascade,
  code text,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint zones_region_name_key unique (region_id, name),
  constraint zones_region_code_key unique (region_id, code)
);

create table if not exists public.woredas (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete cascade,
  code text,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint woredas_zone_name_key unique (zone_id, name),
  constraint woredas_zone_code_key unique (zone_id, code)
);

create table if not exists public.kebeles (
  id uuid primary key default gen_random_uuid(),
  woreda_id uuid not null references public.woredas(id) on delete cascade,
  code text,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint kebeles_woreda_name_key unique (woreda_id, name),
  constraint kebeles_woreda_code_key unique (woreda_id, code)
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null,
  full_name text not null,
  phone text unique,
  avatar_url text,
  region_id uuid not null references public.regions(id),
  zone_id uuid not null references public.zones(id),
  woreda_id uuid not null references public.woredas(id),
  kebele_id uuid not null references public.kebeles(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  household_code text not null unique,
  region_id uuid not null references public.regions(id),
  zone_id uuid not null references public.zones(id),
  woreda_id uuid not null references public.woredas(id),
  kebele_id uuid not null references public.kebeles(id),
  address_line text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.caregiver_profiles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  household_id uuid references public.households(id) on delete set null,
  emergency_contact_name text,
  emergency_contact_phone text,
  preferred_language text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hew_profiles (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  employee_code text not null unique,
  supervisor_name text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.hew_kebele_assignments (
  id uuid primary key default gen_random_uuid(),
  hew_profile_id uuid not null references public.hew_profiles(profile_id) on delete cascade,
  kebele_id uuid not null references public.kebeles(id) on delete cascade,
  is_primary boolean not null default true,
  starts_on date not null default current_date,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hew_kebele_assignments_unique_active unique (hew_profile_id, kebele_id, starts_on)
);

create table if not exists public.hew_caregiver_assignments (
  id uuid primary key default gen_random_uuid(),
  hew_profile_id uuid not null references public.hew_profiles(profile_id) on delete cascade,
  caregiver_profile_id uuid not null references public.caregiver_profiles(profile_id) on delete cascade,
  assigned_by_profile_id uuid references public.profiles(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'inactive', 'transferred')),
  assigned_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hew_caregiver_assignments_unique_pair unique (hew_profile_id, caregiver_profile_id)
);

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  clinic_code text unique,
  name text not null,
  region_id uuid not null references public.regions(id),
  zone_id uuid not null references public.zones(id),
  woreda_id uuid not null references public.woredas(id),
  kebele_id uuid not null references public.kebeles(id),
  address_line text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clinics_name_area_key unique (region_id, zone_id, woreda_id, kebele_id, name)
);

create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  caregiver_profile_id uuid references public.caregiver_profiles(profile_id) on delete set null,
  household_id uuid references public.households(id) on delete set null,
  region_id uuid not null references public.regions(id),
  zone_id uuid not null references public.zones(id),
  woreda_id uuid not null references public.woredas(id),
  kebele_id uuid not null references public.kebeles(id),
  first_name text not null,
  last_name text,
  sex public.child_sex not null,
  date_of_birth date not null,
  birth_facility_id uuid references public.clinics(id) on delete set null,
  registration_source text not null default 'mobile' check (registration_source in ('mobile', 'web', 'migration')),
  photo_url text,
  is_active boolean not null default true,
  created_by_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vaccine_catalog (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.immunization_schedule_rules (
  id uuid primary key default gen_random_uuid(),
  vaccine_id uuid not null references public.vaccine_catalog(id) on delete cascade,
  dose_number integer not null check (dose_number > 0),
  recommended_age_days integer not null check (recommended_age_days >= 0),
  minimum_interval_days integer not null default 0 check (minimum_interval_days >= 0),
  grace_period_days integer not null default 0 check (grace_period_days >= 0),
  is_mandatory boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint immunization_schedule_rules_unique_dose unique (vaccine_id, dose_number)
);

create table if not exists public.child_vaccine_records (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  vaccine_id uuid not null references public.vaccine_catalog(id) on delete restrict,
  dose_number integer not null check (dose_number > 0),
  administered_on date not null,
  recorded_by_profile_id uuid references public.profiles(id) on delete set null,
  facility_id uuid references public.clinics(id) on delete set null,
  batch_number text,
  notes text,
  source public.record_source not null default 'offline',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint child_vaccine_records_unique unique (child_id, vaccine_id, dose_number)
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  vaccine_id uuid references public.vaccine_catalog(id) on delete set null,
  due_date date not null,
  reminder_type text not null check (reminder_type in ('upcoming', 'missed', 'follow_up')),
  channel public.reminder_channel not null default 'push',
  status public.reminder_status not null default 'pending',
  scheduled_at timestamptz not null default now(),
  sent_at timestamptz,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.child_follow_up_visits (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  hew_profile_id uuid references public.hew_profiles(profile_id) on delete set null,
  scheduled_for date not null,
  status public.follow_up_status not null default 'planned',
  priority_rank integer not null default 0,
  notes text,
  created_by_profile_id uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.educational_content (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  body text not null,
  audience public.content_audience not null default 'all',
  is_published boolean not null default false,
  created_by_profile_id uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_feedback (
  id uuid primary key default gen_random_uuid(),
  submitted_by_profile_id uuid references public.profiles(id) on delete set null,
  category text not null,
  subject text not null,
  message text not null,
  status public.feedback_status not null default 'open',
  resolution_notes text,
  resolved_by_profile_id uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_woredas_zone_id on public.woredas(zone_id);
create index if not exists idx_kebeles_woreda_id on public.kebeles(woreda_id);
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_area on public.profiles(region_id, zone_id, woreda_id, kebele_id);
create index if not exists idx_households_area on public.households(region_id, zone_id, woreda_id, kebele_id);
create index if not exists idx_children_caregiver_id on public.children(caregiver_profile_id);
create index if not exists idx_clinics_area on public.clinics(region_id, zone_id, woreda_id, kebele_id);
create index if not exists idx_children_area on public.children(region_id, zone_id, woreda_id, kebele_id);
create index if not exists idx_hew_kebele_assignments_hew on public.hew_kebele_assignments(hew_profile_id);
create index if not exists idx_hew_kebele_assignments_kebele on public.hew_kebele_assignments(kebele_id);
create index if not exists idx_hew_caregiver_assignments_hew on public.hew_caregiver_assignments(hew_profile_id);
create index if not exists idx_hew_caregiver_assignments_caregiver on public.hew_caregiver_assignments(caregiver_profile_id);
create index if not exists idx_child_vaccine_records_child on public.child_vaccine_records(child_id);
create index if not exists idx_child_vaccine_records_facility on public.child_vaccine_records(facility_id);
create index if not exists idx_reminders_child_status on public.reminders(child_id, status);
create index if not exists idx_follow_up_visits_hew on public.child_follow_up_visits(hew_profile_id);
create index if not exists idx_follow_up_visits_child on public.child_follow_up_visits(child_id);
create index if not exists idx_feedback_status on public.community_feedback(status);

create trigger trg_regions_updated_at
before update on public.regions
for each row execute function public.set_updated_at();

create trigger trg_zones_updated_at
before update on public.zones
for each row execute function public.set_updated_at();

create trigger trg_woredas_updated_at
before update on public.woredas
for each row execute function public.set_updated_at();

create trigger trg_kebeles_updated_at
before update on public.kebeles
for each row execute function public.set_updated_at();

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger trg_households_updated_at
before update on public.households
for each row execute function public.set_updated_at();

create trigger trg_caregiver_profiles_updated_at
before update on public.caregiver_profiles
for each row execute function public.set_updated_at();

create trigger trg_hew_profiles_updated_at
before update on public.hew_profiles
for each row execute function public.set_updated_at();

create trigger trg_hew_kebele_assignments_updated_at
before update on public.hew_kebele_assignments
for each row execute function public.set_updated_at();

create trigger trg_hew_caregiver_assignments_updated_at
before update on public.hew_caregiver_assignments
for each row execute function public.set_updated_at();

create trigger trg_clinics_updated_at
before update on public.clinics
for each row execute function public.set_updated_at();

create trigger trg_children_updated_at
before update on public.children
for each row execute function public.set_updated_at();

create trigger trg_vaccine_catalog_updated_at
before update on public.vaccine_catalog
for each row execute function public.set_updated_at();

create trigger trg_immunization_schedule_rules_updated_at
before update on public.immunization_schedule_rules
for each row execute function public.set_updated_at();

create trigger trg_child_vaccine_records_updated_at
before update on public.child_vaccine_records
for each row execute function public.set_updated_at();

create trigger trg_reminders_updated_at
before update on public.reminders
for each row execute function public.set_updated_at();

create trigger trg_child_follow_up_visits_updated_at
before update on public.child_follow_up_visits
for each row execute function public.set_updated_at();

create trigger trg_educational_content_updated_at
before update on public.educational_content
for each row execute function public.set_updated_at();

create trigger trg_community_feedback_updated_at
before update on public.community_feedback
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
$$;

create or replace function public.has_kebele_access(target_kebele_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.hew_kebele_assignments assignment
    where assignment.hew_profile_id = auth.uid()
      and assignment.kebele_id = target_kebele_id
      and (assignment.ends_on is null or assignment.ends_on >= current_date)
  )
$$;

alter table public.regions enable row level security;
alter table public.woredas enable row level security;
alter table public.zones enable row level security;
alter table public.kebeles enable row level security;
alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.caregiver_profiles enable row level security;
alter table public.hew_profiles enable row level security;
alter table public.hew_kebele_assignments enable row level security;
alter table public.hew_caregiver_assignments enable row level security;
alter table public.clinics enable row level security;
alter table public.children enable row level security;
alter table public.vaccine_catalog enable row level security;
alter table public.immunization_schedule_rules enable row level security;
alter table public.child_vaccine_records enable row level security;
alter table public.reminders enable row level security;
alter table public.child_follow_up_visits enable row level security;
alter table public.educational_content enable row level security;
alter table public.community_feedback enable row level security;

create policy "authenticated read regions"
on public.regions
for select
to authenticated
using (true);

create policy "authenticated manage regions"
on public.regions
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "authenticated read woredas"
on public.woredas
for select
to authenticated
using (true);

create policy "authenticated manage woredas"
on public.woredas
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "authenticated read zones"
on public.zones
for select
to authenticated
using (true);

create policy "authenticated manage zones"
on public.zones
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "authenticated read kebeles"
on public.kebeles
for select
to authenticated
using (true);

create policy "authenticated manage kebeles"
on public.kebeles
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "users read own profile or admin"
on public.profiles
for select
to authenticated
using (id = auth.uid() or public.is_admin());

create policy "users update own profile or admin"
on public.profiles
for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

create policy "authenticated insert own profile"
on public.profiles
for insert
to authenticated
with check (id = auth.uid() or public.is_admin());

create policy "users read own household or admin"
on public.households
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.caregiver_profiles caregiver
    where caregiver.profile_id = auth.uid()
      and caregiver.household_id = households.id
  )
  or public.has_kebele_access(households.kebele_id)
);

create policy "hew manage households in area"
on public.households
for all
to authenticated
using (public.is_admin() or public.has_kebele_access(households.kebele_id))
with check (public.is_admin() or public.has_kebele_access(households.kebele_id));

create policy "users manage caregiver profile self or admin"
on public.caregiver_profiles
for all
to authenticated
using (profile_id = auth.uid() or public.is_admin())
with check (profile_id = auth.uid() or public.is_admin());

create policy "users manage hew profile self or admin"
on public.hew_profiles
for all
to authenticated
using (profile_id = auth.uid() or public.is_admin())
with check (profile_id = auth.uid() or public.is_admin());

create policy "hew assignments readable by participants or admin"
on public.hew_kebele_assignments
for select
to authenticated
using (
  public.is_admin()
  or hew_profile_id = auth.uid()
  or exists (
    select 1
    from public.profiles profile
    where profile.id = auth.uid()
      and profile.kebele_id = hew_kebele_assignments.kebele_id
  )
);

create policy "hew assignments managed by admin"
on public.hew_kebele_assignments
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "hew caregiver links readable by participants or admin"
on public.hew_caregiver_assignments
for select
to authenticated
using (
  public.is_admin()
  or hew_profile_id = auth.uid()
  or caregiver_profile_id = auth.uid()
);

create policy "hew caregiver links managed by area HEW or admin"
on public.hew_caregiver_assignments
for insert
to authenticated
with check (
  public.is_admin()
  or hew_profile_id = auth.uid()
);

create policy "hew caregiver links updated by HEW or admin"
on public.hew_caregiver_assignments
for update
to authenticated
using (public.is_admin() or hew_profile_id = auth.uid())
with check (public.is_admin() or hew_profile_id = auth.uid());

create policy "hew caregiver links deleted by HEW or admin"
on public.hew_caregiver_assignments
for delete
to authenticated
using (public.is_admin() or hew_profile_id = auth.uid());

create policy "clinics readable by authenticated"
on public.clinics
for select
to authenticated
using (true);

create policy "clinics managed by admin"
on public.clinics
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "children readable by caregiver, hew, or admin"
on public.children
for select
to authenticated
using (
  public.is_admin()
  or caregiver_profile_id = auth.uid()
  or public.has_kebele_access(kebele_id)
);

create policy "children managed by hew or admin"
on public.children
for insert
to authenticated
with check (
  public.is_admin()
  or public.has_kebele_access(kebele_id)
  or caregiver_profile_id = auth.uid()
);

create policy "children updated by hew or admin"
on public.children
for update
to authenticated
using (public.is_admin() or public.has_kebele_access(kebele_id))
with check (public.is_admin() or public.has_kebele_access(kebele_id));

create policy "vaccines readable by authenticated"
on public.vaccine_catalog
for select
to authenticated
using (true);

create policy "vaccines managed by admin"
on public.vaccine_catalog
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "schedule rules readable by authenticated"
on public.immunization_schedule_rules
for select
to authenticated
using (true);

create policy "schedule rules managed by admin"
on public.immunization_schedule_rules
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "vaccine records readable by caregiver, hew, or admin"
on public.child_vaccine_records
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.children child
    where child.id = child_vaccine_records.child_id
      and child.caregiver_profile_id = auth.uid()
  )
  or exists (
    select 1
    from public.children child
    where child.id = child_vaccine_records.child_id
      and public.has_kebele_access(child.kebele_id)
  )
);

create policy "vaccine records managed by hew or admin"
on public.child_vaccine_records
for insert
to authenticated
with check (
  public.is_admin()
  or exists (
    select 1
    from public.children child
    where child.id = child_vaccine_records.child_id
      and public.has_kebele_access(child.kebele_id)
  )
);

create policy "reminders readable by caregiver, hew, or admin"
on public.reminders
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.children child
    where child.id = reminders.child_id
      and child.caregiver_profile_id = auth.uid()
  )
  or exists (
    select 1
    from public.children child
    where child.id = reminders.child_id
      and public.has_kebele_access(child.kebele_id)
  )
);

create policy "reminders managed by admin"
on public.reminders
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "follow ups readable by caregiver, hew, or admin"
on public.child_follow_up_visits
for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.children child
    where child.id = child_follow_up_visits.child_id
      and child.caregiver_profile_id = auth.uid()
  )
  or exists (
    select 1
    from public.children child
    where child.id = child_follow_up_visits.child_id
      and public.has_kebele_access(child.kebele_id)
  )
);

create policy "follow ups managed by hew or admin"
on public.child_follow_up_visits
for insert
to authenticated
with check (
  public.is_admin()
  or exists (
    select 1
    from public.children child
    where child.id = child_follow_up_visits.child_id
      and public.has_kebele_access(child.kebele_id)
  )
);

create policy "follow ups updated by hew or admin"
on public.child_follow_up_visits
for update
to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.children child
    where child.id = child_follow_up_visits.child_id
      and public.has_kebele_access(child.kebele_id)
  )
)
with check (
  public.is_admin()
  or exists (
    select 1
    from public.children child
    where child.id = child_follow_up_visits.child_id
      and public.has_kebele_access(child.kebele_id)
  )
);

create policy "content readable by authenticated"
on public.educational_content
for select
to authenticated
using (is_published = true or public.is_admin());

create policy "content managed by admin"
on public.educational_content
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "feedback readable by submitter or admin"
on public.community_feedback
for select
to authenticated
using (submitted_by_profile_id = auth.uid() or public.is_admin());

create policy "feedback insert by authenticated"
on public.community_feedback
for insert
to authenticated
with check (submitted_by_profile_id = auth.uid() or public.is_admin());

create policy "feedback managed by admin"
on public.community_feedback
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

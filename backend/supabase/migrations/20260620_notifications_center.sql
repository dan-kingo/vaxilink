-- Notifications Center: extend in-app notifications with admin-facing
-- classification (category + priority) and a resolve workflow so the web
-- Notifications Center can group, filter, and triage alerts.

-- --- New columns -----------------------------------------------------------

alter table public.notifications
  add column if not exists category text not null default 'system',
  add column if not exists priority text not null default 'medium',
  add column if not exists is_resolved boolean not null default false,
  add column if not exists read_at timestamptz,
  add column if not exists resolved_at timestamptz;

-- Constrain to the categories/priorities the UI knows about.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'notifications_category_check'
  ) then
    alter table public.notifications
      add constraint notifications_category_check
      check (category in ('coverage', 'zero_dose', 'feedback', 'system'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'notifications_priority_check'
  ) then
    alter table public.notifications
      add constraint notifications_priority_check
      check (priority in ('high', 'medium', 'low'));
  end if;
end $$;

-- Numeric rank so the API can sort high -> low without client-side reshuffling.
alter table public.notifications
  add column if not exists priority_rank int
  generated always as (
    case priority
      when 'high' then 3
      when 'medium' then 2
      else 1
    end
  ) stored;

-- --- Indexes ---------------------------------------------------------------

create index if not exists idx_notifications_center
  on public.notifications (profile_id, category, priority, is_read, created_at desc);

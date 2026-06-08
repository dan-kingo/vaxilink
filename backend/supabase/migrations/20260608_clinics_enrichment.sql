-- Enrich clinics table: add rating, address_line, working_time, available_services
-- open_now is computed dynamically by the application layer, not stored

-- Add new columns
alter table public.clinics add column if not exists rating numeric(2,1);
alter table public.clinics add column if not exists address_line text;
alter table public.clinics add column if not exists working_time jsonb default '[]'::jsonb;
alter table public.clinics add column if not exists available_services text[] default '{}';

-- Drop open_now if it was added previously (it's computed dynamically)
alter table public.clinics drop column if exists open_now;

-- Populate existing clinics with realistic sample data
update public.clinics set
  rating = round((4.2 + random() * 0.7)::numeric, 1),
  address_line = initcap(name) || ', ' || woreda || ', ' || zone ,
  working_time = '[
    {"day": "Monday", "open": "08:00", "close": "17:00"},
    {"day": "Tuesday", "open": "08:00", "close": "17:00"},
    {"day": "Wednesday", "open": "08:00", "close": "17:00"},
    {"day": "Thursday", "open": "08:00", "close": "17:00"},
    {"day": "Friday", "open": "08:00", "close": "17:00"},
    {"day": "Saturday", "open": "08:00", "close": "12:00"}
  ]'::jsonb,
  available_services = case
    when random() > 0.5
    then '{vaccination,child_immunization,maternal_care,health_education}'::text[]
    else '{vaccination,child_immunization,maternal_care}'::text[]
  end
where rating is null;

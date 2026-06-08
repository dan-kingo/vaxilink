-- Enrich clinics table: add rating, address_line, working_time, available_services, open_now

-- Add new columns
alter table public.clinics add column if not exists rating numeric(2,1);
alter table public.clinics add column if not exists address_line text;
alter table public.clinics add column if not exists working_time jsonb default '[]'::jsonb;
alter table public.clinics add column if not exists available_services text[] default '{}';
alter table public.clinics add column if not exists open_now boolean default false;

-- Populate existing clinics with sample data
update public.clinics set
  rating = 4.5,
  address_line = 'Main Road, near the central market',
  working_time = '[
    {"day": "Monday", "open": "08:00", "close": "17:00"},
    {"day": "Tuesday", "open": "08:00", "close": "17:00"},
    {"day": "Wednesday", "open": "08:00", "close": "17:00"},
    {"day": "Thursday", "open": "08:00", "close": "17:00"},
    {"day": "Friday", "open": "08:00", "close": "17:00"},
    {"day": "Saturday", "open": "08:00", "close": "12:00"}
  ]'::jsonb,
  available_services = '{vaccination,child_immunization,maternal_care,health_education}',
  open_now = true
where rating is null;

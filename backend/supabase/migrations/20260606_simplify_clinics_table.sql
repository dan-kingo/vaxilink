-- Simplify clinics table: remove FK dependencies, store area as text, remove unused columns

-- Drop FK constraints
alter table public.clinics drop constraint if exists clinics_kebele_id_fkey;
alter table public.clinics drop constraint if exists clinics_woreda_id_fkey;
alter table public.clinics drop constraint if exists clinics_zone_id_fkey;
alter table public.clinics drop constraint if exists clinics_region_id_fkey;

-- Drop unique constraint that referenced old columns
alter table public.clinics drop constraint if exists clinics_name_area_key;

-- Drop index on area columns
drop index if exists public.idx_clinics_area;

-- Remove columns no longer needed
alter table public.clinics drop column kebele_id;
alter table public.clinics drop column phone;
alter table public.clinics drop column address_line;

-- Rename FK columns to plain text area names, change type
alter table public.clinics rename column region_id to region;
alter table public.clinics rename column zone_id to zone;
alter table public.clinics rename column woreda_id to woreda;
alter table public.clinics alter column region set data type text;
alter table public.clinics alter column zone set data type text;
alter table public.clinics alter column woreda set data type text;

-- Add facility_type column for HF_Type
alter table public.clinics add column facility_type text;

-- Make clinic_code NOT NULL since it's auto-generated from name
update public.clinics set clinic_code = upper(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g')) where clinic_code is null;
alter table public.clinics alter column clinic_code set not null;

-- Add index on coordinates for nearby-clinic lookups
create index if not exists idx_clinics_coordinates on public.clinics(latitude, longitude);

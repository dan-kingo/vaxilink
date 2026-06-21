-- G20: standardize soft deletes.
-- Households were hard-deleted, which risks orphaning children/caregivers that
-- reference them. Add an is_active flag so deletes become soft and lists can
-- hide inactive rows. (vaccine_catalog and profiles already carry is_active;
-- caregiver/HEW "deletes" deactivate the linked profile instead.)

alter table public.households
  add column if not exists is_active boolean not null default true;

create index if not exists households_is_active_idx
  on public.households (is_active);

-- Health Education Content center: upgrade educational_content for the admin
-- authoring experience. Adds language, summary, thumbnail, engagement metrics,
-- and a content workflow, plus version-history, media-attachment, and
-- workflow-history subsystems for the edit page.

-- --- educational_content: new columns ----------------------------------------

alter table public.educational_content
  add column if not exists language text not null default 'English',
  add column if not exists short_description text,
  add column if not exists thumbnail_url text,
  add column if not exists views bigint not null default 0,
  add column if not exists engagement_rate numeric(5,2) not null default 0,
  add column if not exists workflow_status text not null default 'draft';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'educational_content_workflow_status_check'
  ) then
    alter table public.educational_content
      add constraint educational_content_workflow_status_check
      check (workflow_status in ('draft', 'under_review', 'approved', 'published'));
  end if;
end $$;

create index if not exists idx_content_category on public.educational_content (category);
create index if not exists idx_content_language on public.educational_content (language);
create index if not exists idx_content_published on public.educational_content (is_published);

-- --- Version history ----------------------------------------------------------

create table if not exists public.content_versions (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.educational_content(id) on delete cascade,
  version_number int not null,
  label text not null,
  title text not null,
  body text not null,
  note text,
  created_by_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_content_versions_content
  on public.content_versions (content_id, version_number desc);

-- --- Media attachments --------------------------------------------------------

create table if not exists public.content_media_attachments (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.educational_content(id) on delete cascade,
  file_name text not null,
  file_url text not null,
  file_size bigint not null default 0,
  content_type text,
  uploaded_by_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_content_media_attachments_content
  on public.content_media_attachments (content_id, created_at);

-- --- Workflow history ---------------------------------------------------------

create table if not exists public.content_workflow_history (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.educational_content(id) on delete cascade,
  stage text not null check (stage in ('draft', 'under_review', 'approved', 'published')),
  note text,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_content_workflow_history_content
  on public.content_workflow_history (content_id, created_at);

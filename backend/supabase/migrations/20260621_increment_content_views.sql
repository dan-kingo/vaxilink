-- G22: atomic educational-content view counter.
-- The previous read-then-write lost increments under concurrent views. This
-- function performs the increment in a single statement so the database
-- serializes concurrent calls. Returns the new view count (NULL if not found).

create or replace function public.increment_content_views(content_id uuid)
returns integer
language sql
as $$
  update public.educational_content
  set views = coalesce(views, 0) + 1
  where id = content_id
  returning views;
$$;

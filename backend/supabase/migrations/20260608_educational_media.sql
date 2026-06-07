-- Add media support to educational content
create type if not exists public.content_media_type as enum ('image', 'audio', 'video');

alter table if exists public.educational_content
  add column if not exists media_type public.content_media_type,
  add column if not exists media_url text,
  add column if not exists category text;

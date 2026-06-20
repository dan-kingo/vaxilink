-- Demo seed for the Health Education Content center. Idempotent: only runs when
-- the table is empty. created_at values are spread relative to now() so the date
-- presets and stat trends produce meaningful numbers. Thumbnails use a public
-- placeholder image service so the library renders nicely out of the box.

do $$
declare
  v_hew uuid;
  v_admin uuid;
  v_flag uuid;
begin
  if exists (select 1 from public.educational_content) then
    return;
  end if;

  select id into v_hew from public.profiles where role = 'hew' order by created_at limit 1;
  select id into v_admin from public.profiles where role = 'admin' order by created_at limit 1;

  -- Flagship article (used by the edit page mock: versions + attachments + workflow).
  insert into public.educational_content
    (title, slug, body, short_description, category, language, audience,
     is_published, workflow_status, thumbnail_url, views, engagement_rate,
     created_by_profile_id, published_at, created_at, updated_at)
  values
    ('Why Vaccines Are Important for Your Child''s Future',
     'why-vaccines-are-important',
     '<h2>Why Vaccines Are Important for Your Child''s Future</h2><p>Vaccines protect children from serious diseases and help them grow healthy. They are safe, effective, and free at health facilities.</p><h3>Benefits of Vaccination</h3><ul><li>Protects against life-threatening diseases</li><li>Strengthens the immune system</li><li>Helps children grow and learn better</li><li>Protects the community (herd immunity)</li></ul><h3>When to Vaccinate</h3><p>Children should receive vaccines at the right age. Visit your nearest health post or centers for the vaccination schedule.</p>',
     'A guide for parents and caregivers on how vaccines protect children from serious diseases and help them grow healthy.',
     'Immunization', 'Amharic', 'all',
     true, 'published', 'https://picsum.photos/seed/why-vaccines/400/300', 12845, 8.4,
     v_admin, now() - make_interval(days => 6), now() - make_interval(days => 10), now() - make_interval(days => 6))
  returning id into v_flag;

  insert into public.content_versions (content_id, version_number, label, title, body, note, created_by_profile_id, created_at) values
    (v_flag, 1, '1.0', 'Why Vaccines Are Important for Your Child''s Future', '<p>Initial draft.</p>', 'Draft created.', v_hew, now() - make_interval(days => 10)),
    (v_flag, 2, '2.0', 'Why Vaccines Are Important for Your Child''s Future', '<p>Updated.</p>', 'Updated benefits section.', v_hew, now() - make_interval(days => 8)),
    (v_flag, 3, '3.0', 'Why Vaccines Are Important for Your Child''s Future', '<p>Published.</p>', 'Initial publication.', v_admin, now() - make_interval(days => 6)),
    (v_flag, 4, '3.1', 'Why Vaccines Are Important for Your Child''s Future', '<p>Current.</p>', 'Updated content, added new image and improved description.', v_admin, now() - make_interval(days => 1));

  insert into public.content_media_attachments (content_id, file_name, file_url, file_size, content_type, uploaded_by_profile_id, created_at) values
    (v_flag, 'handwashing.png', 'https://picsum.photos/seed/handwashing/300/200', 1258291, 'image/png', v_admin, now() - make_interval(days => 6)),
    (v_flag, 'vaccine-schedule.pdf', 'https://example.com/vaccine-schedule.pdf', 2516582, 'application/pdf', v_admin, now() - make_interval(days => 6)),
    (v_flag, 'healthy-family.jpg', 'https://picsum.photos/seed/healthy-family/300/200', 1887436, 'image/jpeg', v_admin, now() - make_interval(days => 6)),
    (v_flag, 'immunity-chart.mp4', 'https://example.com/immunity-chart.mp4', 5662310, 'video/mp4', v_admin, now() - make_interval(days => 6));

  insert into public.content_workflow_history (content_id, stage, note, actor_profile_id, created_at) values
    (v_flag, 'draft', 'Draft created.', v_hew, now() - make_interval(days => 10)),
    (v_flag, 'under_review', 'Submitted for review.', v_hew, now() - make_interval(days => 9)),
    (v_flag, 'approved', 'Approved for publication.', v_admin, now() - make_interval(days => 7)),
    (v_flag, 'published', 'Published to communities.', v_admin, now() - make_interval(days => 6));

  -- Library rows.
  insert into public.educational_content
    (title, slug, body, short_description, category, language, audience,
     is_published, workflow_status, thumbnail_url, views, engagement_rate,
     created_by_profile_id, published_at, created_at, updated_at)
  select
    t.title, t.slug, '<p>' || t.descr || '</p>', t.descr, t.category, t.language, 'all',
    t.published, case when t.published then 'published' else 'draft' end,
    'https://picsum.photos/seed/' || t.slug || '/400/300',
    t.views, t.engagement, coalesce(v_admin, v_hew),
    case when t.published then now() - make_interval(days => t.age_days) end,
    now() - make_interval(days => t.age_days),
    now() - make_interval(days => t.age_days)
  from (
    values
      ('Signs of Pneumonia in Children Under 5', 'signs-of-pneumonia', 'Early detection and care tips for pneumonia in young children.', 'Child Health', 'Oromiffa', true, 9632, 7.1, 11),
      ('Clean Water, Healthy Family', 'clean-water-healthy-family', 'Water, sanitation and hygiene tips for households.', 'WASH', 'Tigrinya', true, 7452, 6.3, 16),
      ('Breastfeeding: Best Start for Your Baby', 'breastfeeding-best-start', 'Benefits and best practices for breastfeeding.', 'Nutrition', 'Amharic', false, 0, 0, 3),
      ('Prevent Malaria: Protect Your Family', 'prevent-malaria', 'Prevention and control measures for malaria.', 'Disease Prevention', 'Somali', false, 0, 0, 5),
      ('Family Planning: Plan Your Healthy Family', 'family-planning', 'Information for couples on family planning.', 'Family Health', 'Oromiffa', true, 6235, 5.8, 13),
      ('Newborn Care: The First 28 Days', 'newborn-care-first-28-days', 'Essential care practices for newborns.', 'Child Health', 'Amharic', true, 5842, 5.2, 18),
      ('Handwashing Saves Lives', 'handwashing-saves-lives', 'Why and how to wash hands properly.', 'WASH', 'Tigrinya', true, 4218, 4.9, 8),
      ('Balanced Diet for Growing Children', 'balanced-diet-children', 'Nutrition guidance for children under five.', 'Nutrition', 'Oromiffa', true, 3960, 4.4, 24),
      ('Recognizing Danger Signs in Pregnancy', 'danger-signs-pregnancy', 'When to seek care during pregnancy.', 'Family Health', 'Amharic', true, 3120, 4.1, 33),
      ('Routine Immunization Schedule Explained', 'immunization-schedule-explained', 'A simple guide to the national immunization schedule.', 'Immunization', 'Somali', true, 8740, 6.9, 4),
      ('Preventing Diarrhea in Children', 'preventing-diarrhea', 'Causes, prevention and home care for diarrhea.', 'Disease Prevention', 'Tigrinya', false, 0, 0, 28)
  ) as t(title, slug, descr, category, language, published, views, engagement, age_days);
end $$;

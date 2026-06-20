-- Demo seed for the Feedback Management center. Idempotent: only runs when the
-- feedback table is empty, so real submissions are never duplicated. Submitter
-- ids are resolved from existing profiles (falling back gracefully) and
-- created_at values are spread relative to now() so the date range presets and
-- stat trends surface meaningful numbers.

do $$
declare
  v_hew uuid;
  v_member uuid;
  v_admin uuid;
  v_fb uuid;
begin
  if exists (select 1 from public.community_feedback) then
    return;
  end if;

  select id into v_hew from public.profiles where role = 'hew' order by created_at limit 1;
  select id into v_member from public.profiles where role = 'caregiver' order by created_at limit 1;
  select id into v_admin from public.profiles where role = 'admin' order by created_at limit 1;

  -- Flagship item used by the details page mock.
  insert into public.community_feedback
    (submitted_by_profile_id, category, subject, message, status, priority,
     resolution_notes, created_at, updated_at)
  values
    (coalesce(v_hew, v_member, v_admin), 'Vaccine Supply',
     'Vaccine stock-out at Adama Health Post',
     'There has been no BCG vaccine available for the past two weeks at Adama Health Post. Many mothers came with their newborns but were told to come back later. This is a very concerning situation because newborns should get the vaccine on time. Please help resolve this issue as soon as possible.',
     'in_progress', 'high',
     'Spoke with Woreda Health Office. BCG vaccines have been ordered and will arrive within 3 days. Health Post advised to inform caregivers in the meantime.',
     now() - interval '5 hours', now())
  returning id into v_fb;

  insert into public.feedback_messages (feedback_id, author_profile_id, type, body, created_at) values
    (v_fb, v_admin, 'reply',
     'Thank you for bringing this to our attention. We have notified the woreda health office and are working on restocking the BCG vaccines. We will keep you updated.',
     now() - interval '4 hours'),
    (v_fb, null, 'system', 'Assigned to Supply Chain Team', now() - interval '3 hours 59 minutes');

  insert into public.feedback_status_history (feedback_id, status, note, changed_by_profile_id, created_at) values
    (v_fb, 'new', 'Feedback submitted.', v_hew, now() - interval '5 hours'),
    (v_fb, 'pending', 'Feedback received and under review.', v_admin, now() - interval '4 hours 50 minutes'),
    (v_fb, 'in_progress', 'Woreda notified. Restocking in progress.', v_admin, now() - interval '4 hours');

  -- Remaining list rows. resolved_at/by are filled for resolved items.
  insert into public.community_feedback
    (submitted_by_profile_id, category, subject, message, status, priority,
     resolved_by_profile_id, resolved_at, created_at, updated_at)
  select
    coalesce(t.submitter, v_admin),
    t.category, t.subject, t.message, t.status, t.priority,
    case when t.status = 'resolved' then v_admin end,
    case when t.status = 'resolved' then now() - make_interval(hours => t.age_hours - 2) end,
    now() - make_interval(hours => t.age_hours),
    now()
  from (
    values
      (v_member, 'Health Education', 'Request for health education materials',
       'Our community would benefit from more educational materials on nutrition and immunization for new parents.',
       'in_progress', 'medium', 27),
      (v_member, 'Service Delivery', 'Long waiting time at clinic',
       'Patients are waiting for more than 3 hours to resolve services. Please consider adding more staff during peak hours.',
       'pending', 'high', 30),
      (v_member, 'Infrastructure', 'Health post is too far for elderly people',
       'Elderly community members face difficulty reaching the health post due to distance and lack of transport.',
       'resolved', 'medium', 52),
      (v_hew, 'General Feedback', 'Appreciation for HEW support',
       'I would like to appreciate the HEW for their continuous support to our community. The home visits have been very helpful.',
       'resolved', 'low', 73),
      (v_member, 'Immunization', 'Need more outreach on immunization',
       'Many mothers in our kebele are not aware of the new immunization schedule. More outreach campaigns are needed.',
       'in_progress', 'medium', 99),
      (v_hew, 'Infrastructure', 'Broken equipment at health post',
       'The weighing scale has been broken for over a month and needs repair. We cannot accurately track child growth.',
       'pending', 'high', 124),
      (v_member, 'Service Delivery', 'Friendly and helpful staff',
       'The staff at the health post were very welcoming and answered all of our questions patiently. Thank you!',
       'resolved', 'low', 220)
  ) as t(submitter, category, subject, message, status, priority, age_hours);
end $$;

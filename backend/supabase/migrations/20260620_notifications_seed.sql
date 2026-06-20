-- Demo seed for the Notifications Center. Idempotent: only seeds an admin that
-- currently has no notifications, so re-running is safe and real notifications
-- are never duplicated. `created_at` is spread relative to now() so the date
-- ("day") range presets surface meaningfully different counts.

insert into public.notifications
  (profile_id, category, priority, title, body, is_read, is_resolved, read_at, resolved_at, created_at)
select
  p.id,
  t.category,
  t.priority,
  t.title,
  t.body,
  t.is_read,
  t.is_resolved,
  case when t.is_read then now() - make_interval(hours => t.age_hours - 1) end,
  case when t.is_resolved then now() - make_interval(hours => t.age_hours - 1) end,
  now() - make_interval(hours => t.age_hours)
from public.profiles p
cross join (
  values
    ('coverage',  'high',   'Low coverage in Kebele 12',          'Coverage has dropped below 70% in Kebele 12 (Oromia Region).',                 false, false, 2),
    ('zero_dose', 'high',   'Zero-dose child registered',          'A zero-dose child has been identified in your assigned area.',                 false, false, 5),
    ('feedback',  'medium', 'New feedback received',               'A new feedback has been submitted by a community member.',                     false, false, 27),
    ('system',    'medium', 'System maintenance scheduled',        'System maintenance is scheduled for the end of the month.',                    true,  false, 30),
    ('coverage',  'low',    'Weekly coverage summary available',   'Your weekly coverage summary report is now ready to view.',                    true,  true,  52),
    ('zero_dose', 'high',   'Multiple zero-dose children found',   '5 zero-dose children identified in Kebele 7.',                                 false, false, 73),
    ('feedback',  'high',   'Feedback escalated',                  'Feedback FB-2025-0001248 has been escalated for administrator review.',        true,  false, 99),
    ('system',    'low',    'Password policy update',              'Password policy has been updated. Please review the new requirements.',         true,  true,  124),
    ('coverage',  'medium', 'Coverage target met',                 'Bishoftu Woreda reached its 90% coverage target this period.',                 true,  true,  220),
    ('system',    'high',   'Sync failure detected',               'A field device failed to sync for over 48 hours. Investigate connectivity.',   false, false, 320),
    ('zero_dose', 'medium', 'Defaulter follow-up due',             '12 children are overdue for their next dose in your region.',                  true,  false, 480),
    ('feedback',  'low',    'Feedback resolved',                   'A feedback item you were assigned has been marked resolved.',                  true,  true,  650)
) as t(category, priority, title, body, is_read, is_resolved, age_hours)
where p.role = 'admin'
  and not exists (
    select 1 from public.notifications n where n.profile_id = p.id
  );

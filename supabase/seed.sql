-- Operators to start with. PLACEHOLDER emails are marked: replace them with the real @rvce.edu.in
-- addresses and set status = 'active' before the first sign-in (placeholders are 'invited', so nobody can
-- sign in with them). The co-convener must be real before anything needs a second convener's approval.
insert into public.operators (email, name, role, scopes, status) values
  ('ecell@rvce.edu.in',                    'Convener',                    'convener', '{}',              'active'),
  ('co-convener.placeholder@rvce.edu.in',  '[Co-convener]',               'convener', '{}',              'invited'), -- PLACEHOLDER
  ('hr.placeholder@rvce.edu.in',           'HR',                          'editor',   '{join}',          'invited'), -- PLACEHOLDER
  ('events.placeholder@rvce.edu.in',       'Head of Events & Operations', 'editor',   '{events}',        'invited'), -- PLACEHOLDER
  ('designtech.placeholder@rvce.edu.in',   'Head of Design & Tech',       'editor',   '{home,gallery}',  'invited'), -- PLACEHOLDER
  ('marketing.placeholder@rvce.edu.in',    'Head of Marketing',           'editor',   '{kit,faq}',       'invited')  -- PLACEHOLDER
on conflict (email) do nothing;

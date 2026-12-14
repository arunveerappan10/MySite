-- Projects & Hackathons: personal and hackathon builds, distinct from the client case
-- studies in `projects` (the Work section), which require problem/role/approach/outcome
-- and metrics. Each row gets a card on the home page and its own page at
-- /projects/<slug>.
--
-- slug is the page's address, so it is unique and URL-safe; changing it breaks links
-- already shared. date_label is free text, like every other period in this schema.

create table public.personal_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  project_type text not null,
  date_label text not null,
  summary text not null,
  description text not null,
  tech_stack jsonb not null default '[]'::jsonb,
  event_name text,
  result text,
  team_role text,
  features jsonb not null default '[]'::jsonb,
  image_url text,
  photos jsonb not null default '[]'::jsonb,
  github_url text,
  demo_url text,
  video_url text,
  submission_url text,
  position integer not null default 0 check (position >= 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint personal_projects_slug_format
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint personal_projects_type_valid
    check (project_type in ('hackathon', 'personal', 'open_source')),
  constraint personal_projects_tech_stack_is_array check (jsonb_typeof(tech_stack) = 'array'),
  constraint personal_projects_features_is_array check (jsonb_typeof(features) = 'array'),
  constraint personal_projects_photos_is_array check (jsonb_typeof(photos) = 'array'),

  -- The app writes NULL for an empty optional field; '' would be a second "empty" value.
  constraint personal_projects_event_name_not_blank check (event_name is null or btrim(event_name) <> ''),
  constraint personal_projects_result_not_blank check (result is null or btrim(result) <> ''),
  constraint personal_projects_team_role_not_blank check (team_role is null or btrim(team_role) <> ''),
  constraint personal_projects_github_url_not_blank check (github_url is null or btrim(github_url) <> ''),
  constraint personal_projects_demo_url_not_blank check (demo_url is null or btrim(demo_url) <> ''),
  constraint personal_projects_video_url_not_blank check (video_url is null or btrim(video_url) <> ''),
  constraint personal_projects_submission_url_not_blank
    check (submission_url is null or btrim(submission_url) <> '')
);

alter table public.personal_projects enable row level security;

create trigger set_updated_at
  before update on public.personal_projects
  for each row execute function public.set_updated_at();

create policy "personal_projects_public_select" on public.personal_projects
  for select to anon, authenticated
  using (is_published = true);

create policy "personal_projects_admin_select_all" on public.personal_projects
  for select to authenticated
  using (public.is_admin());

create policy "personal_projects_admin_insert" on public.personal_projects
  for insert to authenticated
  with check (public.is_admin());

create policy "personal_projects_admin_update" on public.personal_projects
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "personal_projects_admin_delete" on public.personal_projects
  for delete to authenticated
  using (public.is_admin());

-- Mirrored in lib/constants.ts SECTION_KEYS.
alter table public.sections drop constraint sections_key_check;
alter table public.sections add constraint sections_key_check check (key in (
  'about','work','personal_projects','experience','skills','recognition',
  'testimonials','certifications','education','volunteering','interests','contact'
));

-- Inserted hidden, just after Work wherever Work currently sits; reordering writes
-- multiples of 10, so 5 above never collides.
insert into public.sections (key, eyebrow, heading, nav_label, position, is_published)
select
  'personal_projects',
  'Projects & Hackathons',
  'Ideas taken from {{concept to working product}}.',
  'Projects',
  coalesce((select position from public.sections where key = 'work'), 20) + 5,
  false
on conflict (key) do nothing;

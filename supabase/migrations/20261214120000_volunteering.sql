-- Volunteering & Community Work: a tenth reorderable, publishable collection, and the
-- section row that renders it.
--
-- period_label is free text for the same reason as experience_entries: no date math
-- happens anywhere, and "Weekends since 2023" is a legitimate value. highlights mirrors
-- the other jsonb {label,value}[] columns so the existing admin array editor drives it.

create table public.volunteering_entries (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  role text not null,
  cause text not null,
  period_label text not null,
  description text not null,
  location text,
  highlights jsonb not null default '[]'::jsonb,
  image_url text,
  -- Uploaded proof file (documents/media bucket) or an external link.
  proof_url text,
  -- The organisation's or event's own page.
  link_url text,
  position integer not null default 0 check (position >= 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- The app writes NULL for an empty optional field; '' would be a second "empty" value.
  constraint volunteering_entries_location_not_blank
    check (location is null or btrim(location) <> ''),
  constraint volunteering_entries_proof_url_not_blank
    check (proof_url is null or btrim(proof_url) <> ''),
  constraint volunteering_entries_link_url_not_blank
    check (link_url is null or btrim(link_url) <> ''),
  constraint volunteering_entries_highlights_is_array
    check (jsonb_typeof(highlights) = 'array')
);

alter table public.volunteering_entries enable row level security;

create trigger set_updated_at
  before update on public.volunteering_entries
  for each row execute function public.set_updated_at();

create policy "volunteering_entries_public_select" on public.volunteering_entries
  for select to anon, authenticated
  using (is_published = true);

create policy "volunteering_entries_admin_select_all" on public.volunteering_entries
  for select to authenticated
  using (public.is_admin());

create policy "volunteering_entries_admin_insert" on public.volunteering_entries
  for insert to authenticated
  with check (public.is_admin());

create policy "volunteering_entries_admin_update" on public.volunteering_entries
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "volunteering_entries_admin_delete" on public.volunteering_entries
  for delete to authenticated
  using (public.is_admin());

-- The set of section keys is fixed by this constraint and mirrored in
-- lib/constants.ts SECTION_KEYS. If this drop fails, the constraint carries a different
-- name in your database: look it up under Table Editor → sections → Constraints.
alter table public.sections drop constraint sections_key_check;
alter table public.sections add constraint sections_key_check check (key in (
  'about','work','experience','skills','recognition',
  'testimonials','certifications','education','volunteering','interests','contact'
));

-- Inserted hidden, so the page is unchanged until entries exist and the section is
-- switched on from /admin/sections. Placed just before Interests, wherever Interests
-- currently sits; reordering writes multiples of 10, so 5 below never collides.
insert into public.sections (key, eyebrow, heading, nav_label, position, is_published)
select
  'volunteering',
  'Volunteering & Community Work',
  'Showing up {{beyond the day job}}.',
  'Community',
  greatest(coalesce((select position from public.sections where key = 'interests'), 85) - 5, 0),
  false
on conflict (key) do nothing;

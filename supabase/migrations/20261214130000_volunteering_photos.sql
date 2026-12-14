-- Volunteering moves off the home page onto its own page (/volunteering), and each entry
-- gains a photo gallery that opens full-screen there.
--
-- photos is an ordered jsonb array of public URLs in the media bucket, the same shape as
-- the other jsonb string arrays (tech_stack, skill items). Defaults to [] so existing
-- rows need no backfill.
--
-- Apply this before deploying the code that reads it: the new admin form writes the
-- column, while the code already live ignores it.

alter table public.volunteering_entries
  add column photos jsonb not null default '[]'::jsonb;

alter table public.volunteering_entries
  add constraint volunteering_entries_photos_is_array
  check (jsonb_typeof(photos) = 'array');

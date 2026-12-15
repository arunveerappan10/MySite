-- Photo galleries move to a private bucket, and a gallery can be locked so that only
-- visitors holding an access code from the admin can open it.
--
--   private-photos       bucket with no public read. Visitors get short-lived signed
--                        URLs from the server, so a photo has no permanent address.
--   photos_locked        per volunteering entry / personal project. When true, the server
--                        signs that gallery's URLs only for a visitor with a live code.
--   photo_access_requests visitors asking for a code (name, email, reason).
--   photo_access_codes   codes the admin issued, stored as SHA-256 hashes only.
--
-- Apply this before deploying the code that reads it: the code already live never
-- touches these objects, while the new code needs all of them.

-- ── Private bucket ──────────────────────────────────────────────────────────
-- Same size limit and image types as media, so the gallery uploader accepts the same
-- files. Rows still store the object's /object/public/ address as its identifier
-- (parseStorageUrl reads bucket and path back out of it), but that address does not
-- serve anything for a private bucket: only a signed URL does.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('private-photos', 'private-photos', false, 5242880,
   array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml'])
on conflict (id) do nothing;

-- Admin only, for every command. Select is needed for the admin form's thumbnails,
-- which it signs with the admin's own session. Visitors never read this bucket
-- directly: the server signs their URLs with the service-role key after checking
-- their code.
create policy "private_photos_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'private-photos' and public.is_admin());

create policy "private_photos_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'private-photos' and public.is_admin());

create policy "private_photos_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'private-photos' and public.is_admin());

create policy "private_photos_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'private-photos' and public.is_admin());

-- ── Lock switch per gallery ─────────────────────────────────────────────────
alter table public.volunteering_entries
  add column photos_locked boolean not null default false;

alter table public.personal_projects
  add column photos_locked boolean not null default false;

-- ── Access requests ─────────────────────────────────────────────────────────
-- Visitors insert through the Server Action, after Zod, Turnstile and rate limiting.
-- Like enquiries, the anon insert policy is a floor: it only lets a new request in as
-- pending and undecided.
create table public.photo_access_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  reason text not null,
  -- The page the visitor asked from, e.g. /volunteering, so the code email links back.
  page_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  ip_hash text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  constraint photo_access_requests_name_not_blank check (length(btrim(name)) > 0),
  constraint photo_access_requests_email_not_blank check (length(btrim(email)) > 0),
  constraint photo_access_requests_reason_not_blank check (length(btrim(reason)) > 0),
  constraint photo_access_requests_page_path_format check (page_path is null or page_path ~ '^/[A-Za-z0-9/_-]*$')
);

create index photo_access_requests_created_idx on public.photo_access_requests (created_at desc);

alter table public.photo_access_requests enable row level security;

create policy "photo_access_requests_public_insert" on public.photo_access_requests
  for insert to anon, authenticated
  with check (status = 'pending' and decided_at is null);

create policy "photo_access_requests_admin_select" on public.photo_access_requests
  for select to authenticated
  using (public.is_admin());

create policy "photo_access_requests_admin_update" on public.photo_access_requests
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "photo_access_requests_admin_delete" on public.photo_access_requests
  for delete to authenticated
  using (public.is_admin());

-- ── Access codes ────────────────────────────────────────────────────────────
-- The plain code is shown to the admin once and never stored. Visitors' codes are
-- checked by the server with the service-role key, so there is no anon policy at all:
-- no visitor can list codes or even their hashes.
create table public.photo_access_codes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.photo_access_requests (id) on delete set null,
  -- Who the code is for, e.g. "Priya, recruiter at Acme".
  label text not null,
  email text,
  code_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now(),
  constraint photo_access_codes_label_not_blank check (length(btrim(label)) > 0),
  constraint photo_access_codes_email_not_blank check (email is null or length(btrim(email)) > 0),
  constraint photo_access_codes_expiry_after_creation check (expires_at > created_at)
);

create index photo_access_codes_created_idx on public.photo_access_codes (created_at desc);

alter table public.photo_access_codes enable row level security;

create policy "photo_access_codes_admin_select" on public.photo_access_codes
  for select to authenticated
  using (public.is_admin());

create policy "photo_access_codes_admin_insert" on public.photo_access_codes
  for insert to authenticated
  with check (public.is_admin());

create policy "photo_access_codes_admin_update" on public.photo_access_codes
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "photo_access_codes_admin_delete" on public.photo_access_codes
  for delete to authenticated
  using (public.is_admin());

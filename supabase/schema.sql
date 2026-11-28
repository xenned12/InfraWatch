-- =============================================================================
-- DPWH Infra-Watch PH — Supabase PostgreSQL Schema, RLS, Storage & Realtime
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------
create table if not exists public.citizens (
  uid uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 3 and 120),
  phone text not null check (
    char_length(phone) between 10 and 20
    and phone ~ '^(\+63 ?9[0-9]{2} ?[0-9]{3} ?[0-9]{4}|09[0-9]{9})$'
  ),
  email text not null check (char_length(email) between 5 and 160),
  selfie_url text not null check (char_length(selfie_url) between 5 and 200000),
  verified_at text not null check (char_length(verified_at) between 4 and 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.officers (
  uid uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 3 and 120),
  email text not null check (char_length(email) between 5 and 160),
  region_scope text not null default 'ALL' check (
    char_length(region_scope) between 2 and 32
    and region_scope ~ '^[A-Z0-9_\-]+$'
  ),
  district_scope text not null default 'ALL' check (
    char_length(district_scope) between 2 and 64
    and district_scope ~ '^[A-Za-z0-9_\-]+$'
  ),
  role_title text not null check (char_length(role_title) between 3 and 120),
  role text not null default 'officer' check (role in ('admin', 'officer')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id text primary key check (
    char_length(id) between 5 and 64
    and id ~ '^[a-zA-Z0-9_\-]+$'
  ),
  citizen_uid uuid not null references public.citizens (uid) on delete restrict,
  region_id text not null check (char_length(region_id) between 2 and 32),
  district_id text not null check (char_length(district_id) between 2 and 64),
  district_name text not null check (char_length(district_name) between 3 and 160),
  auto_detected_district_name text not null check (char_length(auto_detected_district_name) between 3 and 160),
  is_overridden boolean not null default false,
  category text not null check (char_length(category) between 3 and 140),
  severity text not null check (severity in ('low', 'medium', 'high')),
  location_text text not null check (char_length(location_text) between 2 and 240),
  municipality text not null check (char_length(municipality) between 2 and 120),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  map_x double precision not null default 0,
  map_y double precision not null default 0,
  description text not null check (char_length(description) between 10 and 1500),
  status text not null default 'Submitted' check (
    status in ('Submitted', 'Verified', 'Crew Dispatched', 'Resolved')
  ),
  submitted_at text not null check (char_length(submitted_at) between 4 and 64),
  sla_hours_remaining integer not null default 72 check (sla_hours_remaining between 0 and 720),
  photo_url text not null check (char_length(photo_url) between 5 and 400000),
  citizen_full_name text not null check (char_length(citizen_full_name) between 3 and 120),
  citizen_phone text not null check (char_length(citizen_phone) between 10 and 20),
  citizen_email text not null check (char_length(citizen_email) between 5 and 160),
  citizen_selfie_url text not null check (char_length(citizen_selfie_url) between 5 and 200000),
  remarks text not null default '' check (char_length(remarks) <= 600),
  resolution_note text not null default '' check (char_length(resolution_note) <= 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_complaints_citizen_uid on public.complaints (citizen_uid);
create index if not exists idx_complaints_region_id on public.complaints (region_id);
create index if not exists idx_complaints_district_id on public.complaints (district_id);
create index if not exists idx_complaints_status on public.complaints (status);
create index if not exists idx_complaints_created_at on public.complaints (created_at desc);

-- -----------------------------------------------------------------------------
-- 2. Security Helper Functions (Zero-Trust RBAC)
-- Replace 'xenned12@gmail.com' below if you want a different bootstrapped admin.
-- -----------------------------------------------------------------------------
create or replace function public.is_dpwh_bootstrapped_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = auth.uid()
      and lower(u.email) = 'xenned12@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

create or replace function public.is_dpwh_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_dpwh_bootstrapped_admin()
    or exists (
      select 1
      from public.officers o
      where o.uid = auth.uid()
        and o.active = true
        and o.role = 'admin'
    );
$$;

create or replace function public.is_dpwh_officer()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select public.is_dpwh_bootstrapped_admin()
    or exists (
      select 1
      from public.officers o
      where o.uid = auth.uid()
        and o.active = true
    );
$$;

create or replace function public.current_auth_email()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select lower(email) from auth.users where id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- 3. Immutable Field & Timestamp Protection Triggers
-- -----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_citizens_touch_updated_at on public.citizens;
create trigger trg_citizens_touch_updated_at
  before update on public.citizens
  for each row
  execute function public.touch_updated_at();

drop trigger if exists trg_officers_touch_updated_at on public.officers;
create trigger trg_officers_touch_updated_at
  before update on public.officers
  for each row
  execute function public.touch_updated_at();

create or replace function public.protect_complaint_immutable_fields()
returns trigger
language plpgsql
as $$
begin
  if new.id <> old.id
    or new.citizen_uid <> old.citizen_uid
    or new.region_id <> old.region_id
    or new.district_id <> old.district_id
    or new.district_name <> old.district_name
    or new.auto_detected_district_name <> old.auto_detected_district_name
    or new.is_overridden <> old.is_overridden
    or new.category <> old.category
    or new.severity <> old.severity
    or new.location_text <> old.location_text
    or new.municipality <> old.municipality
    or new.lat <> old.lat
    or new.lng <> old.lng
    or new.map_x <> old.map_x
    or new.map_y <> old.map_y
    or new.description <> old.description
    or new.submitted_at <> old.submitted_at
    or new.sla_hours_remaining <> old.sla_hours_remaining
    or new.photo_url <> old.photo_url
    or new.citizen_full_name <> old.citizen_full_name
    or new.citizen_phone <> old.citizen_phone
    or new.citizen_email <> old.citizen_email
    or new.citizen_selfie_url <> old.citizen_selfie_url
    or new.created_at <> old.created_at
  then
    raise exception 'Only status, remarks, and resolution_note may be updated on a complaint ticket.';
  end if;

  if old.status = 'Resolved' and not public.is_dpwh_admin() then
    raise exception 'Resolved tickets are locked. Only an admin officer may reopen or edit them.';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_complaints_protect_immutable on public.complaints;
create trigger trg_complaints_protect_immutable
  before update on public.complaints
  for each row
  execute function public.protect_complaint_immutable_fields();

-- -----------------------------------------------------------------------------
-- 4. PostgreSQL Privileges & Row-Level Security (RLS) Policies
-- -----------------------------------------------------------------------------
revoke all on public.citizens, public.officers, public.complaints from anon;

grant usage on schema public to authenticated;
grant select, insert, update on public.citizens to authenticated;
grant select, insert, update, delete on public.officers to authenticated;
grant select, insert, update, delete on public.complaints to authenticated;
grant execute on function
  public.is_dpwh_bootstrapped_admin(),
  public.is_dpwh_admin(),
  public.is_dpwh_officer(),
  public.current_auth_email()
to authenticated;

alter table public.citizens enable row level security;
alter table public.officers enable row level security;
alter table public.complaints enable row level security;

-- Citizens (PII Isolation)
drop policy if exists "citizens_select_owner_or_officer" on public.citizens;
create policy "citizens_select_owner_or_officer"
  on public.citizens for select
  using (auth.uid() = uid or public.is_dpwh_officer());

drop policy if exists "citizens_insert_self" on public.citizens;
create policy "citizens_insert_self"
  on public.citizens for insert
  with check (
    auth.uid() = uid
    and lower(email) = public.current_auth_email()
  );

drop policy if exists "citizens_update_self" on public.citizens;
create policy "citizens_update_self"
  on public.citizens for update
  using (auth.uid() = uid)
  with check (
    auth.uid() = uid
    and lower(email) = public.current_auth_email()
  );

-- Officers (Admin-Managed RBAC — Prevents Self-Promotion)
drop policy if exists "officers_select_self_or_admin" on public.officers;
create policy "officers_select_self_or_admin"
  on public.officers for select
  using (auth.uid() = uid or public.is_dpwh_admin());

drop policy if exists "officers_insert_admin_only" on public.officers;
create policy "officers_insert_admin_only"
  on public.officers for insert
  with check (public.is_dpwh_admin());

drop policy if exists "officers_update_admin_only" on public.officers;
create policy "officers_update_admin_only"
  on public.officers for update
  using (public.is_dpwh_admin())
  with check (public.is_dpwh_admin());

drop policy if exists "officers_delete_admin_only" on public.officers;
create policy "officers_delete_admin_only"
  on public.officers for delete
  using (public.is_dpwh_admin());

-- Complaints (Citizen Owner + DPWH Officer Dispatch)
drop policy if exists "complaints_select_owner_or_officer" on public.complaints;
create policy "complaints_select_owner_or_officer"
  on public.complaints for select
  using (citizen_uid = auth.uid() or public.is_dpwh_officer());

drop policy if exists "complaints_insert_verified_citizen" on public.complaints;
create policy "complaints_insert_verified_citizen"
  on public.complaints for insert
  with check (
    citizen_uid = auth.uid()
    and lower(citizen_email) = public.current_auth_email()
    and status = 'Submitted'
    and resolution_note = ''
    and exists (select 1 from public.citizens c where c.uid = auth.uid())
  );

drop policy if exists "complaints_update_officer" on public.complaints;
create policy "complaints_update_officer"
  on public.complaints for update
  using (public.is_dpwh_admin() or (public.is_dpwh_officer() and status <> 'Resolved'))
  with check (public.is_dpwh_officer());

drop policy if exists "complaints_delete_admin_only" on public.complaints;
create policy "complaints_delete_admin_only"
  on public.complaints for delete
  using (public.is_dpwh_admin());

-- -----------------------------------------------------------------------------
-- 5. Supabase Realtime (Live Sync Between Citizen & Office Apps)
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'complaints'
  ) then
    alter publication supabase_realtime add table public.complaints;
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 6. Private Storage Bucket & RLS for Evidence Photos & KYC Selfies
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidence',
  'evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "evidence_upload_own_folder" on storage.objects;
create policy "evidence_upload_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] in ('selfies', 'complaints')
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "evidence_update_own_folder" on storage.objects;
create policy "evidence_update_own_folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] in ('selfies', 'complaints')
    and (storage.foldername(name))[2] = auth.uid()::text
  )
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] in ('selfies', 'complaints')
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "evidence_read_owner_or_officer" on storage.objects;
create policy "evidence_read_owner_or_officer"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'evidence'
    and (
      (storage.foldername(name))[2] = auth.uid()::text
      or public.is_dpwh_officer()
    )
  );

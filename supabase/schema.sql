-- ============================================================
-- CV TAILOR — SUPABASE SCHEMA (safe to re-run)
-- ============================================================

create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.user_cvs (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  raw_text        text,
  structured_data jsonb not null default '{}',
  source_file_url text,
  source_filename text,
  source_mimetype text,
  last_parsed_at  timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint user_cvs_user_id_unique unique (user_id)
);

create table if not exists public.generated_cvs (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  job_title        text,
  company_name     text,
  job_url          text,
  job_description  text,
  template_id      text not null,
  tailored_data    jsonb not null default '{}',
  pdf_url          text,
  pdf_storage_path text,
  word_count       int,
  created_at       timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_user_cvs_user_id      on public.user_cvs(user_id);
create index if not exists idx_generated_cvs_user_id on public.generated_cvs(user_id);
create index if not exists idx_generated_cvs_created on public.generated_cvs(created_at desc);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_user_cvs_updated_at on public.user_cvs;
create trigger set_user_cvs_updated_at
  before update on public.user_cvs
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- GRANTS
-- ============================================================
grant select, insert, update         on public.profiles      to authenticated;
grant select, insert, update, delete on public.user_cvs      to authenticated;
grant select, insert, delete         on public.generated_cvs to authenticated;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles      enable row level security;
alter table public.user_cvs      enable row level security;
alter table public.generated_cvs enable row level security;

-- profiles
drop policy if exists "Users can view own profile"    on public.profiles;
drop policy if exists "Users can update own profile"  on public.profiles;
drop policy if exists "Users can insert own profile"  on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- user_cvs
drop policy if exists "Users can view own CV"   on public.user_cvs;
drop policy if exists "Users can insert own CV" on public.user_cvs;
drop policy if exists "Users can update own CV" on public.user_cvs;
drop policy if exists "Users can delete own CV" on public.user_cvs;
create policy "Users can view own CV"
  on public.user_cvs for select using (auth.uid() = user_id);
create policy "Users can insert own CV"
  on public.user_cvs for insert with check (auth.uid() = user_id);
create policy "Users can update own CV"
  on public.user_cvs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own CV"
  on public.user_cvs for delete using (auth.uid() = user_id);

-- generated_cvs
drop policy if exists "Users can view own generated CVs"   on public.generated_cvs;
drop policy if exists "Users can insert own generated CVs" on public.generated_cvs;
drop policy if exists "Users can delete own generated CVs" on public.generated_cvs;
create policy "Users can view own generated CVs"
  on public.generated_cvs for select using (auth.uid() = user_id);
create policy "Users can insert own generated CVs"
  on public.generated_cvs for insert with check (auth.uid() = user_id);
create policy "Users can delete own generated CVs"
  on public.generated_cvs for delete using (auth.uid() = user_id);

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cv-uploads', 'cv-uploads', false, 10485760,
  array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
) on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'generated-cvs', 'generated-cvs', false, 10485760,
  array['application/pdf']
) on conflict (id) do nothing;

-- Storage RLS: cv-uploads
drop policy if exists "Users can upload own CVs"        on storage.objects;
drop policy if exists "Users can read own CV uploads"   on storage.objects;
drop policy if exists "Users can delete own CV uploads" on storage.objects;
create policy "Users can upload own CVs"
  on storage.objects for insert
  with check (bucket_id = 'cv-uploads' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can read own CV uploads"
  on storage.objects for select
  using (bucket_id = 'cv-uploads' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can delete own CV uploads"
  on storage.objects for delete
  using (bucket_id = 'cv-uploads' and auth.uid()::text = (storage.foldername(name))[1]);

-- Storage RLS: generated-cvs
drop policy if exists "Users can upload own generated CVs"  on storage.objects;
drop policy if exists "Users can read own generated CVs"    on storage.objects;
drop policy if exists "Users can delete own generated PDFs" on storage.objects;
create policy "Users can upload own generated CVs"
  on storage.objects for insert
  with check (bucket_id = 'generated-cvs' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can read own generated CVs"
  on storage.objects for select
  using (bucket_id = 'generated-cvs' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can delete own generated PDFs"
  on storage.objects for delete
  using (bucket_id = 'generated-cvs' and auth.uid()::text = (storage.foldername(name))[1]);

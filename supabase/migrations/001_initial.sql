-- ─────────────────────────────────────────────────────────────────────────────
-- MedReport — Initial Schema Migration
-- Run this in your Supabase SQL editor or via `supabase db push`
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── Profiles ────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── Cases ───────────────────────────────────────────────────────────────────
create table if not exists public.cases (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null,
  notes       text,
  status      text not null default 'active' check (status in ('active', 'archived')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.cases enable row level security;

create policy "Users can manage own cases"
  on public.cases for all
  using (auth.uid() = user_id);

create index cases_user_id_idx on public.cases(user_id);

-- ─── Reports ─────────────────────────────────────────────────────────────────
create table if not exists public.reports (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  case_id     uuid references public.cases(id) on delete set null,
  file_name   text not null,
  file_path   text not null,
  file_type   text not null,
  file_size   bigint not null default 0,
  status      text not null default 'pending'
                check (status in ('pending', 'processing', 'ready', 'failed', 'quarantined')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "Users can manage own reports"
  on public.reports for all
  using (auth.uid() = user_id);

create index reports_user_id_idx on public.reports(user_id);
create index reports_case_id_idx on public.reports(case_id);

-- ─── AI Explanations ─────────────────────────────────────────────────────────
create table if not exists public.ai_explanations (
  id                  uuid primary key default uuid_generate_v4(),
  report_id           uuid not null references public.reports(id) on delete cascade,
  locale              text not null check (locale in ('en', 'ar')),
  summary             text not null,
  fields_explained    jsonb not null default '[]',
  what_to_discuss     jsonb not null default '[]',
  glossary            jsonb not null default '[]',
  pipeline_version    text not null,
  human_review_needed boolean not null default false,
  created_at          timestamptz not null default now()
);

alter table public.ai_explanations enable row level security;

create policy "Users can view explanations for own reports"
  on public.ai_explanations for select
  using (
    exists (
      select 1 from public.reports r
      where r.id = ai_explanations.report_id
        and r.user_id = auth.uid()
    )
  );

create index ai_explanations_report_id_idx on public.ai_explanations(report_id);

-- ─── Questions (Follow-up Q&A) ────────────────────────────────────────────────
create table if not exists public.questions (
  id          uuid primary key default uuid_generate_v4(),
  case_id     uuid not null references public.cases(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  question    text not null,
  answer      text,
  status      text not null default 'pending'
                check (status in ('pending', 'answered', 'failed')),
  created_at  timestamptz not null default now()
);

alter table public.questions enable row level security;

create policy "Users can manage own questions"
  on public.questions for all
  using (auth.uid() = user_id);

create index questions_case_id_idx on public.questions(case_id);

-- ─── Audit Log ───────────────────────────────────────────────────────────────
create table if not exists public.audit_log (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references auth.users(id) on delete set null,
  event       text not null,
  entity_type text,
  entity_id   uuid,
  metadata    jsonb,
  created_at  timestamptz not null default now()
);

alter table public.audit_log enable row level security;

-- Only service role can insert; users cannot read
create policy "Service role only"
  on public.audit_log for all
  using (false);

-- ─── Storage Buckets ─────────────────────────────────────────────────────────
-- Run via Supabase dashboard or CLI: supabase storage create medical-reports
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'medical-reports',
  'medical-reports',
  false,
  20971520, -- 20 MB
  array['application/pdf', 'image/jpeg', 'image/png', 'image/tiff']
) on conflict (id) do nothing;

create policy "Users can upload own files"
  on storage.objects for insert
  with check (
    bucket_id = 'medical-reports'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can read own files"
  on storage.objects for select
  using (
    bucket_id = 'medical-reports'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own files"
  on storage.objects for delete
  using (
    bucket_id = 'medical-reports'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- ─── updated_at trigger ──────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_cases_updated_at
  before update on public.cases
  for each row execute procedure public.set_updated_at();

create trigger set_reports_updated_at
  before update on public.reports
  for each row execute procedure public.set_updated_at();

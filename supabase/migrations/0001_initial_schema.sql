-- NOEEUM initial database schema
-- Paste this whole file into Supabase Dashboard > SQL Editor > New query, then click "Run".

-- =========================================================
-- 1. PROFILES (one row per user, created automatically on sign-up)
-- =========================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  avatar_url text,
  level integer not null default 1,
  points integer not null default 0,
  show_email boolean not null default true,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Users may only edit these columns themselves (not level / points).
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url, show_email, onboarding_completed)
  on public.profiles to authenticated;

-- Create a profile automatically when someone signs up (email or Google).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- 2. ONBOARDING ANSWERS
-- =========================================================
create table public.onboarding_answers (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  goal text,
  event_type text,
  experience_level text,
  challenges text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.onboarding_answers enable row level security;

create policy "Users manage their own onboarding answers"
  on public.onboarding_answers for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- =========================================================
-- 3. SMART PLANNER: EVENTS + PRACTICE SESSIONS
-- =========================================================
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  event_type text not null,
  event_date date not null,
  created_at timestamptz not null default now()
);

create index events_user_id_idx on public.events (user_id);
alter table public.events enable row level security;

create policy "Users manage their own events"
  on public.events for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table public.plan_sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  days_before integer not null check (days_before >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index plan_sessions_event_id_idx on public.plan_sessions (event_id);
create index plan_sessions_user_id_idx on public.plan_sessions (user_id);
alter table public.plan_sessions enable row level security;

create policy "Users manage their own plan sessions"
  on public.plan_sessions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- =========================================================
-- 4. PRACTICE ATTEMPTS (recordings + AI results)
-- Scores / transcript / feedback are written only by the server (AI function),
-- so users can create and read attempts but cannot fake their scores.
-- =========================================================
create table public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic_id text,
  topic_title text not null,
  prompt text,
  plan_session_id uuid references public.plan_sessions (id) on delete set null,
  duration_seconds integer check (duration_seconds >= 0),
  audio_path text,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'done', 'failed')),
  transcript text,
  total_score integer check (total_score between 0 and 100),
  metrics jsonb,
  feedback text,
  created_at timestamptz not null default now()
);

create index practice_attempts_user_id_idx on public.practice_attempts (user_id, created_at desc);
alter table public.practice_attempts enable row level security;

create policy "Users view their own attempts"
  on public.practice_attempts for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users create their own attempts"
  on public.practice_attempts for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users delete their own attempts"
  on public.practice_attempts for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update on public.practice_attempts from authenticated;
grant insert (topic_id, topic_title, prompt, plan_session_id, duration_seconds, audio_path)
  on public.practice_attempts to authenticated;

-- =========================================================
-- 5. BOOTCAMP PROGRESS
-- =========================================================
create table public.bootcamp_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course_id text not null,
  completed_lessons integer not null default 0 check (completed_lessons >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

alter table public.bootcamp_progress enable row level security;

create policy "Users manage their own bootcamp progress"
  on public.bootcamp_progress for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- =========================================================
-- 6. ACHIEVEMENTS (unlocked by the server only)
-- =========================================================
create table public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

alter table public.user_achievements enable row level security;

create policy "Users view their own achievements"
  on public.user_achievements for select to authenticated
  using ((select auth.uid()) = user_id);

-- =========================================================
-- 7. STORAGE: private bucket for voice recordings
-- Files must be saved as  <user-id>/<file-name>
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recordings',
  'recordings',
  false,
  26214400, -- 25 MB
  array['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav']
);

create policy "Users upload their own recordings"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users read their own recordings"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users delete their own recordings"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'recordings'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

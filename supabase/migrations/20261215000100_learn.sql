-- Only short learning notes and lesson summaries. No voice recordings or transcripts.
create table public.learner_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  notes jsonb not null default '{}' check (jsonb_typeof(notes) = 'object' and octet_length(notes::text) <= 4096)
);
create table public.lesson_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  topic text not null check (char_length(topic) between 1 and 140),
  summary text check (char_length(summary) <= 1000),
  next_step text check (char_length(next_step) <= 500)
);
create index lesson_history_user_date on public.lesson_history(user_id, created_at desc);
alter table public.learner_profiles enable row level security;
alter table public.lesson_history enable row level security;
revoke all on public.learner_profiles, public.lesson_history from public, anon, authenticated;
grant select, insert, update on public.learner_profiles to authenticated;
grant select, insert on public.lesson_history to authenticated;
create policy own_profile on public.learner_profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_history on public.lesson_history for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

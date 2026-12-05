-- Topic titles in each learner language (for lists and the lesson path).
-- Filled from lessons already written in that language, or translated by the AI in the background.
create table if not exists public.topic_translations (
  topic_id uuid not null references public.curriculum_topics(id) on delete cascade,
  language_code text not null references public.languages(code),
  title text not null,
  source text not null default 'ai' check (source in ('ai', 'lesson', 'human')),
  created_at timestamptz not null default now(),
  primary key (topic_id, language_code)
);

alter table public.topic_translations enable row level security;
drop policy if exists "read topic translations" on public.topic_translations;
create policy "read topic translations" on public.topic_translations for select using (auth.role() = 'authenticated');

grant select on public.topic_translations to authenticated;
grant all on public.topic_translations to service_role;

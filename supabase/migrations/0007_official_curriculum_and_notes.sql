-- Official curriculum uploaded by the admin (PDF → AI extraction → review → publish), and teacher notes.
-- Decisions (2026-12-05): the admin owns the curriculum; publishing replaces the drafts for the classes/subjects it
-- covers (old topics are archived, not deleted, so progress is kept). Teachers add notes to official topics.
-- Children see notes from their class teachers and from teachers they follow.

-- ───────── Curriculum imports ─────────
create table if not exists public.curriculum_imports (
  id uuid primary key default gen_random_uuid(),
  country_code text not null references public.countries(code),
  file_name text not null,
  file_path text not null,
  status text not null default 'processing' check (status in ('processing', 'ready', 'failed', 'published')),
  error text,
  pages int,
  extracted jsonb not null default '[]'::jsonb,   -- [{id, subject, level_id, term, title, objectives[]}]
  created_by text,                                -- admin email
  created_at timestamptz not null default now(),
  published_at timestamptz
);
alter table public.curriculum_imports enable row level security; -- service role only (admin pages)
grant all on public.curriculum_imports to service_role;

alter table public.curriculum_topics add column if not exists archived boolean not null default false;
alter table public.curriculum_topics add column if not exists import_id uuid references public.curriculum_imports(id) on delete set null;
create index if not exists curriculum_topics_official_idx on public.curriculum_topics(level_id, subject_id) where curriculum_id is null and class_id is null and not archived;

-- Subjects can now come from uploaded curricula (Basic Science, Social Studies…).
alter table public.subjects add column if not exists sort int not null default 100;

-- ───────── Teacher notes on official topics ─────────
create table if not exists public.topic_notes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.accounts(id) on delete cascade,
  topic_id uuid not null references public.curriculum_topics(id) on delete cascade,
  lesson_text text,
  hidden boolean not null default false,          -- admin moderation
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (teacher_id, topic_id)
);
create index if not exists topic_notes_topic_idx on public.topic_notes(topic_id);
alter table public.topic_notes enable row level security;
drop policy if exists "read visible notes" on public.topic_notes;
create policy "read visible notes" on public.topic_notes for select
  using (auth.role() = 'authenticated' and (not hidden or teacher_id = auth.uid()));
grant select on public.topic_notes to authenticated;
grant all on public.topic_notes to service_role;

-- Files can belong to a note (no teacher curriculum needed any more).
alter table public.materials alter column curriculum_id drop not null;
alter table public.materials add column if not exists note_id uuid references public.topic_notes(id) on delete cascade;
create index if not exists materials_note_idx on public.materials(note_id);

-- ───────── Children follow teachers ─────────
create table if not exists public.child_teacher_follows (
  child_id uuid not null references public.children(id) on delete cascade,
  teacher_id uuid not null references public.accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (child_id, teacher_id)
);
alter table public.child_teacher_follows enable row level security;
drop policy if exists "parent manages follows" on public.child_teacher_follows;
create policy "parent manages follows" on public.child_teacher_follows for all
  using (public.is_parent_of(child_id)) with check (public.is_parent_of(child_id));
grant select, insert, update, delete on public.child_teacher_follows to authenticated;
grant all on public.child_teacher_follows to service_role;

-- Teacher directory now counts notes instead of curricula.
create or replace function public.teacher_directory(q text default null, p_id uuid default null)
returns table (id uuid, display_name text, school_name text, country_code text, curricula_count int, school_plan boolean)
language sql stable security definer set search_path = public as $$
  select a.id, a.display_name, a.school_name, a.country_code,
    (select count(*)::int from topic_notes n where n.teacher_id = a.id and not n.hidden),
    exists (select 1 from subscriptions s where s.account_id = a.id and s.plan_code = 'school'
            and s.status = 'active' and s.current_period_end > now())
  from accounts a
  where a.role = 'teacher'
    and auth.role() = 'authenticated'
    and (p_id is null or a.id = p_id)
    and (q is null or q = '' or a.display_name ilike '%' || q || '%' or a.school_name ilike '%' || q || '%')
  order by 6 desc, 5 desc, a.display_name
  limit 50;
$$;

-- ───────── Storage for uploaded curriculum PDFs (admin only, private) ─────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('curricula', 'curricula', false, 52428800)
on conflict (id) do nothing;

-- Teacher-published curricula and learning materials, visible to every signed-in user.
-- Children choose curricula (official + any teacher's). The admin can hide anything.

alter table public.accounts add column if not exists school_name text;

-- A curriculum published by a teacher. The official national curriculum is the seeded topics (curriculum_id is null).
create table if not exists public.curricula (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,   -- optional: the class it was made for
  title text not null,
  description text,
  author_name text not null default '',
  school_name text,
  country_code text not null references public.countries(code),
  level_id text not null references public.levels(id),
  subject_id text not null references public.subjects(id),
  hidden boolean not null default false,                             -- set by the admin
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists curricula_country_level_idx on public.curricula(country_code, level_id);
create index if not exists curricula_owner_idx on public.curricula(owner_id);
create index if not exists curricula_class_idx on public.curricula(class_id);

alter table public.curriculum_topics add column if not exists curriculum_id uuid references public.curricula(id) on delete cascade;
alter table public.curriculum_topics add column if not exists lesson_text text;  -- the teacher's own written lesson
create index if not exists curriculum_topics_curriculum_idx on public.curriculum_topics(curriculum_id);

-- Uploaded files (PDFs, images, worksheets…), stored in the private "materials" storage bucket.
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts(id) on delete cascade,
  curriculum_id uuid not null references public.curricula(id) on delete cascade,
  topic_id uuid references public.curriculum_topics(id) on delete cascade,
  title text not null,
  file_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists materials_curriculum_idx on public.materials(curriculum_id);
create index if not exists materials_topic_idx on public.materials(topic_id);

-- Curricula a child has chosen to follow (in addition to the official one).
create table if not exists public.child_curricula (
  child_id uuid not null references public.children(id) on delete cascade,
  curriculum_id uuid not null references public.curricula(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (child_id, curriculum_id)
);

-- Move existing class-only teacher topics into a curriculum per class (now visible to everyone).
insert into public.curricula (owner_id, class_id, title, author_name, country_code, level_id, subject_id)
select c.teacher_id, c.id, c.name, coalesce(a.display_name, ''), c.country_code, c.level_id, c.subject_id
from public.classes c
join public.accounts a on a.id = c.teacher_id
where exists (select 1 from public.curriculum_topics t where t.class_id = c.id and t.curriculum_id is null)
  and not exists (select 1 from public.curricula k where k.class_id = c.id);

update public.curriculum_topics t set curriculum_id = k.id
from public.curricula k
where t.class_id = k.class_id and t.curriculum_id is null;

-- ───────────── Row-level security ─────────────
alter table public.curricula enable row level security;
alter table public.materials enable row level security;
alter table public.child_curricula enable row level security;

drop policy if exists "read visible curricula" on public.curricula;
create policy "read visible curricula" on public.curricula for select
  using (auth.role() = 'authenticated' and (not hidden or owner_id = auth.uid()));
drop policy if exists "owner writes curricula" on public.curricula;
create policy "owner writes curricula" on public.curricula for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "read visible materials" on public.materials;
create policy "read visible materials" on public.materials for select
  using (auth.role() = 'authenticated' and (not hidden or owner_id = auth.uid()));
drop policy if exists "owner writes materials" on public.materials;
create policy "owner writes materials" on public.materials for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "parent manages child curricula" on public.child_curricula;
create policy "parent manages child curricula" on public.child_curricula for all
  using (public.is_parent_of(child_id)) with check (public.is_parent_of(child_id));

-- Topics of a hidden curriculum are hidden too (except from their owner).
drop policy if exists "read topics" on public.curriculum_topics;
create policy "read topics" on public.curriculum_topics for select using (
  auth.role() = 'authenticated' and (
    curriculum_id is null
    or exists (select 1 from public.curricula k where k.id = curriculum_id and (not k.hidden or k.owner_id = auth.uid()))
  )
);

grant select, insert, update, delete on public.curricula, public.materials, public.child_curricula to authenticated;
grant all on public.curricula, public.materials, public.child_curricula to service_role;

-- ───────────── Teacher directory ─────────────
-- Public teacher info only (name, school, country, counts). Accounts stay private otherwise.
create or replace function public.teacher_directory(q text default null, p_id uuid default null)
returns table (id uuid, display_name text, school_name text, country_code text, curricula_count int, school_plan boolean)
language sql stable security definer set search_path = public as $$
  select a.id, a.display_name, a.school_name, a.country_code,
    (select count(*)::int from curricula k where k.owner_id = a.id and not k.hidden),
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

-- The teachers of the classes a child has joined (for "From your school"). Parent of the child only.
create or replace function public.child_teachers(p_child uuid)
returns table (teacher_id uuid, display_name text, school_name text, class_name text, school_plan boolean)
language sql stable security definer set search_path = public as $$
  select distinct a.id, a.display_name, a.school_name, c.name,
    exists (select 1 from subscriptions s where s.account_id = a.id and s.plan_code = 'school'
            and s.status = 'active' and s.current_period_end > now())
  from class_members m
  join classes c on c.id = m.class_id
  join accounts a on a.id = c.teacher_id
  where m.child_id = p_child and public.is_parent_of(p_child);
$$;

grant execute on function public.teacher_directory(text, uuid) to authenticated, service_role;
grant execute on function public.child_teachers(uuid) to authenticated, service_role;

-- ───────────── File storage ─────────────
-- Private bucket; the app uploads with the service role and hands out short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit)
values ('materials', 'materials', false, 10485760)
on conflict (id) do nothing;

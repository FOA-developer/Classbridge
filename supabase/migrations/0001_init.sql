-- ClassBridge initial schema
-- Run with `supabase db reset` locally, or paste into the Supabase SQL editor.

create extension if not exists pgcrypto;

-- ───────────── Reference data ─────────────
create table public.countries (
  code text primary key,                 -- NG, TZ, RW, SZ, SO
  name text not null,
  currency text not null,                -- NGN, TZS, RWF, SZL, USD
  curriculum_name text not null,
  status text not null default 'active' check (status in ('active','coming_soon')),
  sort int not null default 0
);

create table public.languages (
  code text primary key,                 -- en, ha, yo, ig, ss ...
  name text not null,
  native_name text not null,
  status text not null default 'planned' check (status in ('active','beta','planned')),
  tts_lang text,                         -- BCP-47 tag for speech synthesis, if any
  sort int not null default 0
);

create table public.country_languages (
  country_code text references public.countries(code) on delete cascade,
  language_code text references public.languages(code) on delete cascade,
  primary key (country_code, language_code)
);

create table public.subjects (
  id text primary key,                   -- math, english
  name text not null,
  icon text not null default '📘'
);

create table public.levels (
  id text primary key,                   -- NG-P4, SZ-G4 ...
  country_code text not null references public.countries(code) on delete cascade,
  name text not null,
  stage text not null check (stage in ('primary','secondary')),
  sort int not null
);

-- ───────────── Accounts ─────────────
create table public.accounts (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('parent','teacher')),
  display_name text not null,
  country_code text references public.countries(code) default 'NG',
  ui_language text references public.languages(code) default 'en',
  parent_pin_hash text,
  created_at timestamptz not null default now()
);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.accounts(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  level_id text not null references public.levels(id),
  country_code text not null references public.countries(code),
  language_code text not null references public.languages(code),
  panda_name text,
  avatar text not null default 'panda',
  school text,
  pin_hash text,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on public.children(parent_id);

-- ───────────── Subscriptions ─────────────
create table public.plans (
  code text primary key,                 -- basic_individual, basic_family, premium_individual, premium_family
  name text not null,
  tier text not null check (tier in ('basic','premium')),
  kind text not null check (kind in ('individual','family')),
  max_children int not null
);

create table public.plan_prices (
  plan_code text references public.plans(code) on delete cascade,
  currency text not null,
  amount numeric not null,
  primary key (plan_code, currency)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null unique references public.accounts(id) on delete cascade,
  plan_code text not null references public.plans(code),
  status text not null check (status in ('active','expired','cancelled')),
  currency text not null,
  amount numeric not null,
  current_period_end timestamptz not null,
  provider text not null default 'simulated',
  provider_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────── Classes ─────────────
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.accounts(id) on delete cascade,
  name text not null,
  country_code text not null references public.countries(code),
  subject_id text not null references public.subjects(id),
  level_id text not null references public.levels(id),
  join_code text not null unique,
  created_at timestamptz not null default now()
);

create table public.class_members (
  class_id uuid references public.classes(id) on delete cascade,
  child_id uuid references public.children(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, child_id)
);

-- ───────────── Curriculum & content ─────────────
create table public.curriculum_topics (
  id uuid primary key default gen_random_uuid(),
  country_code text not null references public.countries(code),
  subject_id text not null references public.subjects(id),
  level_id text not null references public.levels(id),
  term int not null default 1,
  title text not null,
  objectives text[] not null default '{}',
  sort int not null default 0,
  source text not null default 'seed' check (source in ('seed','teacher')),
  class_id uuid references public.classes(id) on delete cascade,
  review_status text not null default 'draft' check (review_status in ('draft','approved')),
  sample_key text,                       -- links to a pre-written sample lesson
  seed_key text unique,                  -- stable key for idempotent seeding
  created_at timestamptz not null default now()
);
create index on public.curriculum_topics(level_id, subject_id);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.curriculum_topics(id) on delete cascade,
  language_code text not null references public.languages(code),
  content jsonb not null,
  ai_generated boolean not null default true,
  review_status text not null default 'unreviewed' check (review_status in ('unreviewed','approved','flagged')),
  version int not null default 1,
  created_at timestamptz not null default now(),
  unique (topic_id, language_code)
);

-- ───────────── Learning records ─────────────
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  client_uuid uuid not null unique,      -- idempotency key (offline sync)
  child_id uuid not null references public.children(id) on delete cascade,
  topic_id uuid not null references public.curriculum_topics(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  score int not null,
  total int not null,
  answers jsonb not null default '[]',
  offline boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.quiz_attempts(child_id, created_at desc);

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  client_uuid uuid unique,
  child_id uuid not null references public.children(id) on delete cascade,
  type text not null,                    -- lesson_opened, explain_again, hint, downloaded ...
  topic_id uuid references public.curriculum_topics(id) on delete set null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.activity_events(child_id, created_at desc);

create table public.topic_mastery (
  child_id uuid references public.children(id) on delete cascade,
  topic_id uuid references public.curriculum_topics(id) on delete cascade,
  score numeric not null default 0,
  attempts int not null default 0,
  status text not null default 'new' check (status in ('new','learning','needs_practice','mastered')),
  updated_at timestamptz not null default now(),
  primary key (child_id, topic_id)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  days int[] not null default '{1,2,3,4,5}',   -- 0 = Sunday
  time text not null default '16:00',          -- HH:MM local
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  child_id uuid references public.children(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications(account_id, created_at desc);

create table public.ai_usage (
  account_id uuid references public.accounts(id) on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (account_id, day)
);

-- ───────────── Helper functions (security definer) ─────────────
create or replace function public.is_parent_of(p_child uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from children where id = p_child and parent_id = auth.uid());
$$;

create or replace function public.is_teacher_of(p_child uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from class_members cm join classes c on c.id = cm.class_id
    where cm.child_id = p_child and c.teacher_id = auth.uid()
  );
$$;

create or replace function public.owns_class(p_class uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from classes where id = p_class and teacher_id = auth.uid());
$$;

create or replace function public.child_in_my_family_class(p_class uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from class_members cm join children ch on ch.id = cm.child_id
    where cm.class_id = p_class and ch.parent_id = auth.uid()
  );
$$;

-- Parent links one of their children to a class by join code.
create or replace function public.join_class(p_code text, p_child uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_class uuid;
begin
  if not exists (select 1 from children where id = p_child and parent_id = auth.uid()) then
    raise exception 'not your child';
  end if;
  select id into v_class from classes where upper(join_code) = upper(trim(p_code));
  if v_class is null then
    raise exception 'invalid code';
  end if;
  insert into class_members(class_id, child_id) values (v_class, p_child) on conflict do nothing;
  return v_class;
end;
$$;

-- ───────────── Row Level Security ─────────────
alter table public.countries enable row level security;
alter table public.languages enable row level security;
alter table public.country_languages enable row level security;
alter table public.subjects enable row level security;
alter table public.levels enable row level security;
alter table public.plans enable row level security;
alter table public.plan_prices enable row level security;
alter table public.accounts enable row level security;
alter table public.children enable row level security;
alter table public.subscriptions enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.curriculum_topics enable row level security;
alter table public.lessons enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.activity_events enable row level security;
alter table public.topic_mastery enable row level security;
alter table public.reminders enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_usage enable row level security;

-- Public reference data (landing & pricing pages are visible before sign-in)
create policy "read countries" on public.countries for select using (true);
create policy "read languages" on public.languages for select using (true);
create policy "read country_languages" on public.country_languages for select using (true);
create policy "read subjects" on public.subjects for select using (true);
create policy "read levels" on public.levels for select using (true);
create policy "read plans" on public.plans for select using (true);
create policy "read plan_prices" on public.plan_prices for select using (true);

-- Accounts: each user sees/edits only their own row
create policy "own account select" on public.accounts for select using (id = auth.uid());
create policy "own account insert" on public.accounts for insert with check (id = auth.uid());
create policy "own account update" on public.accounts for update using (id = auth.uid());
-- Teachers may see the display name of parents? No: not needed, intentionally omitted.

-- Children: parent full access; linked teacher read-only
create policy "parent children all" on public.children for all
  using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy "teacher reads linked children" on public.children for select
  using (public.is_teacher_of(id));

-- Subscriptions: owner reads; writes happen server-side with the service role
create policy "own subscription select" on public.subscriptions for select using (account_id = auth.uid());

-- Classes
create policy "teacher classes all" on public.classes for all
  using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy "parent reads children's classes" on public.classes for select
  using (public.child_in_my_family_class(id));

create policy "teacher reads members" on public.class_members for select using (public.owns_class(class_id));
create policy "teacher removes members" on public.class_members for delete using (public.owns_class(class_id));
create policy "parent reads own members" on public.class_members for select using (public.is_parent_of(child_id));
create policy "parent removes own members" on public.class_members for delete using (public.is_parent_of(child_id));

-- Curriculum: readable by all signed-in users; teachers write topics for their classes
create policy "read topics" on public.curriculum_topics for select using (auth.role() = 'authenticated');
create policy "teacher writes class topics" on public.curriculum_topics for insert
  with check (source = 'teacher' and class_id is not null and public.owns_class(class_id));
create policy "teacher updates class topics" on public.curriculum_topics for update
  using (class_id is not null and public.owns_class(class_id));
create policy "teacher deletes class topics" on public.curriculum_topics for delete
  using (class_id is not null and public.owns_class(class_id));

-- Lessons: readable by signed-in users; written by the server (service role)
create policy "read lessons" on public.lessons for select using (auth.role() = 'authenticated');

-- Child-scoped learning records
create policy "parent quiz all" on public.quiz_attempts for all
  using (public.is_parent_of(child_id)) with check (public.is_parent_of(child_id));
create policy "teacher quiz read" on public.quiz_attempts for select using (public.is_teacher_of(child_id));

create policy "parent events all" on public.activity_events for all
  using (public.is_parent_of(child_id)) with check (public.is_parent_of(child_id));
create policy "teacher events read" on public.activity_events for select using (public.is_teacher_of(child_id));

create policy "parent mastery all" on public.topic_mastery for all
  using (public.is_parent_of(child_id)) with check (public.is_parent_of(child_id));
create policy "teacher mastery read" on public.topic_mastery for select using (public.is_teacher_of(child_id));

create policy "parent reminders all" on public.reminders for all
  using (public.is_parent_of(child_id)) with check (public.is_parent_of(child_id));

create policy "own notifications all" on public.notifications for all
  using (account_id = auth.uid()) with check (account_id = auth.uid());

create policy "own ai usage read" on public.ai_usage for select using (account_id = auth.uid());

grant execute on function public.join_class(text, uuid) to authenticated;

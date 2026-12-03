-- Plans v2: Free (replaces Basic), Individual, Family, School. Basic Family is removed.
-- Safe to run on a database that already has the old plans or on an empty one.

alter table public.plans drop constraint if exists plans_tier_check;
alter table public.plans drop constraint if exists plans_kind_check;

insert into public.plans (code, name, tier, kind, max_children) values
  ('free', 'Free', 'free', 'individual', 1),
  ('individual', 'Individual', 'premium', 'individual', 1),
  ('family', 'Family', 'premium', 'family', 4),
  ('school', 'School', 'premium', 'school', 200)
on conflict (code) do update set name = excluded.name, tier = excluded.tier, kind = excluded.kind, max_children = excluded.max_children;

-- Move existing subscriptions to the new plans. Basic subscriptions become Free (= no subscription).
update public.subscriptions set plan_code = 'individual' where plan_code = 'premium_individual';
update public.subscriptions set plan_code = 'family' where plan_code = 'premium_family';
delete from public.subscriptions where plan_code in ('basic_individual', 'basic_family');
delete from public.plans where code in ('basic_individual', 'basic_family', 'premium_individual', 'premium_family');

alter table public.plans add constraint plans_tier_check check (tier in ('free', 'premium'));
alter table public.plans add constraint plans_kind_check check (kind in ('individual', 'family', 'school'));

-- Is this child in a class whose teacher (school) has an active School plan?
-- Only answers for the child's own parent, so it can't be used to probe other families.
create or replace function public.child_has_school_plan(p_child uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_parent_of(p_child) and exists (
    select 1
    from public.class_members m
    join public.classes c on c.id = m.class_id
    join public.subscriptions s on s.account_id = c.teacher_id
    where m.child_id = p_child
      and s.plan_code = 'school'
      and s.status = 'active'
      and s.current_period_end > now()
  );
$$;

grant execute on function public.child_has_school_plan(uuid) to authenticated, service_role;

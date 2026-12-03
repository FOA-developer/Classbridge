-- Table privileges for Supabase API roles.
-- Newer Supabase projects don't automatically grant tables created in the SQL editor to the
-- API roles, which causes "permission denied for table ...". Row Level Security (0001_init.sql)
-- still decides which ROWS each user can see or change; these grants only allow access to the tables.

grant usage on schema public to anon, authenticated, service_role;

-- Server-side service role (seed script, subscriptions, AI lesson cache): full access, bypasses RLS.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Signed-in users: table access, filtered row-by-row by the RLS policies.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Visitors who aren't signed in: read-only reference data only (landing/pricing).
grant select on public.countries, public.languages, public.country_languages,
  public.subjects, public.levels, public.plans, public.plan_prices to anon;

-- Apply the same rules to tables added by future migrations.
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated, service_role;

-- Grants a real, DB-level 'admin' role full read/write access to the
-- tables the new Admin Dashboard needs (listings, tours, users). Without
-- this, the admin UI's queries are still subject to whatever RLS policies
-- already restrict tenant/landlord access, and will silently return
-- partial or empty data even though the app code is correct.
--
-- ADDITIVE ONLY: this does not remove or change any existing tenant/
-- landlord-scoped policies. Postgres RLS policies for the same command are
-- OR'd together, so a row is visible if ANY policy allows it.
--
-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).

-- SECURITY DEFINER so this function runs with the privileges of whoever
-- created it (normally the table owner), which lets it read public.users
-- without itself being subject to that table's RLS -- avoiding the
-- "policy on users queries users" infinite recursion you'd otherwise hit
-- by inlining this subquery directly into each policy below.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.users
    where user_id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "Admins can view all listings" on public.listings;
create policy "Admins can view all listings"
  on public.listings for select
  using (public.is_admin());

drop policy if exists "Admins can update all listings" on public.listings;
create policy "Admins can update all listings"
  on public.listings for update
  using (public.is_admin());

drop policy if exists "Admins can delete all listings" on public.listings;
create policy "Admins can delete all listings"
  on public.listings for delete
  using (public.is_admin());

drop policy if exists "Admins can view all tours" on public.tours;
create policy "Admins can view all tours"
  on public.tours for select
  using (public.is_admin());

drop policy if exists "Admins can update all tours" on public.tours;
create policy "Admins can update all tours"
  on public.tours for update
  using (public.is_admin());

drop policy if exists "Admins can view all user profiles" on public.users;
create policy "Admins can view all user profiles"
  on public.users for select
  using (public.is_admin());

-- No policy added for public.messages here on purpose -- see the separate
-- note in supabase/migrations/0007_secure_messages_rls.sql about the
-- current state of that table's RLS before deciding whether admins need a
-- dedicated policy there too.

-- To make an existing account an admin, run this manually (there is no
-- signup flow for the admin role -- see PROJECT_OVERVIEW.md):
--   update public.users set role = 'admin' where email = 'you@example.com';

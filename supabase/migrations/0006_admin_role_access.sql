
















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










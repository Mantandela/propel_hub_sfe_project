-- Backs the two remaining tenant-side tabs (Favorites, My Bookings) and the
-- new "Schedule Tour" flow in Messages, plus turns the landlord's "Tour
-- Schedules" stat and "Tour Bookings" tab from static placeholders into
-- real features.
--
-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).

create table if not exists public.favorites (
  favorite_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(user_id) on delete cascade,
  listing_id uuid not null references public.listings(listing_id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id)
);

create table if not exists public.tours (
  tour_id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(listing_id) on delete cascade,
  tenant_id uuid not null references public.users(user_id) on delete cascade,
  landlord_id uuid not null references public.users(user_id) on delete cascade,
  tour_type text not null check (tour_type in ('virtual', 'in_person')),
  scheduled_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'declined', 'cancelled', 'completed')),
  notes text,
  created_at timestamptz not null default now()
);

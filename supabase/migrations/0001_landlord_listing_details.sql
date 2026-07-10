-- Adds the structured property-detail fields the landlord "Upload Property" /
-- "Manage Properties" screens need: bedrooms, bathrooms, square footage,
-- deposit, commute notes, an amenities checklist, and an approval_status
-- field for the future admin-approval workflow (admin dashboard not built
-- yet, but listings should already carry a 'pending' state so that work can
-- slot in later without another migration).
--
-- All additive and nullable/defaulted, so it's safe to run against the
-- existing (currently empty) listings table.
--
-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).
-- The anon key used by the app cannot run DDL, so this can't be applied from
-- application code.

alter table public.listings
  add column if not exists bedrooms smallint,
  add column if not exists bathrooms numeric(3, 1),
  add column if not exists square_feet integer,
  add column if not exists deposit_amount numeric,
  add column if not exists transit_notes text,
  add column if not exists amenities text[] not null default '{}',
  add column if not exists approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected'));

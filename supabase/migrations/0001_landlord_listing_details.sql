













alter table public.listings
  add column if not exists bedrooms smallint,
  add column if not exists bathrooms numeric(3, 1),
  add column if not exists square_feet integer,
  add column if not exists deposit_amount numeric,
  add column if not exists transit_notes text,
  add column if not exists amenities text[] not null default '{}',
  add column if not exists approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected'));

-- Prevents duplicate phone numbers at registration, matching the existing
-- protection on users.email (users_email_key). Checked the live table first
-- -- no two existing rows share a phone number, so this is safe to apply.
--
-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).

alter table public.users
  add constraint users_phone_key unique (phone);

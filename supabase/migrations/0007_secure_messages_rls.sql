-- NOT auto-applied -- read this before running it.
--
-- FINDING (discovered while building the Admin Dashboard, unrelated to it):
-- empirically tested against the live project on 2026-07-11 by creating a
-- brand-new tenant account with zero conversations and querying
-- `public.messages` directly (bypassing the app's UI, which normally
-- filters to `sender_id = me OR receiver_id = me`). That account could
-- read EVERY message on the platform, not just its own. The app's
-- `.or(sender_id.eq...,receiver_id.eq...)` filter in MessagesView.jsx is
-- only a convenience filter, not a security boundary -- there is currently
-- no RLS policy actually restricting who can read `public.messages`.
--
-- In other words: any signed-in user (tenant or landlord) can currently
-- read every private conversation on the platform via a direct API call,
-- not just the "Secure Discussions" they're actually part of.
--
-- This migration locks that down: only the sender, the receiver, or an
-- admin (via is_admin(), defined in 0006_admin_role_access.sql) can read
-- or insert a given row. Run 0006 first.
--
-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New
-- query) -- review it with your teammate first since it changes who can
-- read existing data, then test the Messages tab on both a tenant and
-- landlord account afterward to confirm normal chat still works.

alter table public.messages enable row level security;

drop policy if exists "Users can view their own conversations" on public.messages;
create policy "Users can view their own conversations"
  on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id or public.is_admin());

drop policy if exists "Users can send messages as themselves" on public.messages;
create policy "Users can send messages as themselves"
  on public.messages for insert
  with check (auth.uid() = sender_id);

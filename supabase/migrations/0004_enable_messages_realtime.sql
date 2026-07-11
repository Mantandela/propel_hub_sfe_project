-- Enables Supabase Realtime replication for the messages table.
--
-- Without this, MessagesView.jsx's postgres_changes subscription never
-- fires (confirmed directly: subscribed, inserted a row, no event arrived
-- within several seconds). The app now appends your own sent messages
-- locally so sending no longer depends on this, but you still won't see
-- the OTHER person's incoming messages while a thread is open until this
-- is enabled -- only a manual reselect/reload would show them.
--
-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).

alter publication supabase_realtime add table public.messages;

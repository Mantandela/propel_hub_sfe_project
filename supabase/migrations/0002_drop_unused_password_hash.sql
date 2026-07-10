-- Fixes registration silently defaulting every new account to 'tenant'.
--
-- Root cause: public.users.password_hash is NOT NULL with no default, a
-- leftover from the abandoned Express/JWT auth system (see HANDOFF.md --
-- "Auth is 100% Supabase Auth... authControllers.js / authRoutes.js were
-- deleted"). registerUser() in authService.js correctly never sets it,
-- since Supabase Auth owns credentials now. Every registration's insert
-- into public.users was failing with a NOT NULL violation -- silently, as
-- far as the signed-up user could tell, because their auth.users account
-- (email + password) was still created successfully by supabase.auth.signUp().
-- With no public.users row to hold their chosen role, every later login
-- fell back to loginUser()'s `role: profile?.role || 'tenant'` default --
-- regardless of whether "I want to list apartments" was selected at signup.
--
-- No code anywhere reads or writes password_hash (grepped the repo to confirm),
-- so it's safe to drop outright rather than just relaxing the NOT NULL.
--
-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).

alter table public.users
  drop column if exists password_hash;

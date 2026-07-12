import { supabase } from './supabaseClient';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Log a user into the application via Supabase Auth
 * and resolve their registered profile data.
 */
export const loginUser = async (email, password) => {
  const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  // Deliberately generic — don't reveal whether the email or the password
  // was the wrong part.
  if (loginError) throw new Error('The username or password you entered is incorrect. Please try again.');

  // Grab the logged-in user's role from the public.users table
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('role')
    .eq('user_id', authData.user.id)
    .single();

  if (profileError) {
    console.warn('Could not load user role, defaulting to tenant:', profileError.message);
  }

  return {
    user: authData.user,
    role: profile?.role || 'tenant',
  };
};

/**
 * Register a new user via Supabase Auth and create their
 * matching profile row in public.users.
 */
export const registerUser = async ({ email, password, fullName, phone, role }) => {
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedPhone = phone.trim();

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  // Check phone uniqueness up front. Unlike email, phone has no auth-layer
  // check via signUp() — without this, a phone collision would only be
  // caught by the DB constraint on the Step 2 insert below, after an auth
  // account already exists with no matching profile row.
  const { data: existingPhone } = await supabase.from('users').select('user_id').eq('phone', trimmedPhone).maybeSingle();

  if (existingPhone) {
    throw new Error('An account with that phone number already exists.');
  }

  // Step 1: Create the auth account (Supabase handles password hashing internally)
  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email: trimmedEmail,
    password,
  });

  if (signUpError) {
    if (signUpError.code === 'user_already_exists') {
      throw new Error('An account with that email already exists. Please sign in instead.');
    }
    throw signUpError;
  }

  if (!authData?.user) {
    throw new Error('Could not establish user authentication instance.');
  }

  // Step 2: Insert the profile row into public.users
  // Note: no password field here — Supabase Auth already owns credential storage.
  const { error: insertError } = await supabase.from('users').insert([
    {
      user_id: authData.user.id,
      user_name: fullName,
      email: trimmedEmail,
      role: role,
      phone: trimmedPhone,
    },
  ]);

  if (insertError) {
    if (insertError.code === '23505' && insertError.message?.includes('users_phone_key')) {
      throw new Error('An account with that phone number already exists.');
    }
    if (insertError.code === '23505') {
      throw new Error('An account with that email already exists. Please sign in instead.');
    }
    throw insertError;
  }

  // signUp() may auto-confirm and establish a live session immediately,
  // which fires App.jsx's onAuthStateChange listener before this profile
  // row exists — that race causes it to default the role to 'tenant' and
  // never re-check. Sign back out so the user lands on the sign-in screen
  // and their next explicit loginUser() reads the correct, already-saved role.
  await supabase.auth.signOut();

  return authData.user;
};
import { supabase } from './supabaseClient';

/**
 * Log a user into the application via Supabase Auth
 * and resolve their registered profile data.
 */
export const loginUser = async (email, password) => {
  const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (loginError) throw loginError;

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
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  // Step 1: Create the auth account (Supabase handles password hashing internally)
  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (signUpError) throw signUpError;

  if (!authData?.user) {
    throw new Error('Could not establish user authentication instance.');
  }

  // Step 2: Insert the profile row into public.users
  // Note: no password field here — Supabase Auth already owns credential storage.
  const { error: insertError } = await supabase.from('users').insert([
    {
      user_id: authData.user.id,
      user_name: fullName,
      email: email,
      role: role,
      phone: phone,
    },
  ]);

  if (insertError) throw insertError;

  return authData.user;
};
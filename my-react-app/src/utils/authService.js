import { supabase } from './supabaseClient';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


export const loginUser = async (email, password) => {
  const { data: authData, error: loginError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  
  
  if (loginError) throw new Error('The username or password you entered is incorrect. Please try again.');

  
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


export const registerUser = async ({ email, password, fullName, phone, role }) => {
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedPhone = phone.trim();

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  
  
  
  
  const { data: existingPhone } = await supabase.from('users').select('user_id').eq('phone', trimmedPhone).maybeSingle();

  if (existingPhone) {
    throw new Error('An account with that phone number already exists.');
  }

  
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

  
  
  
  
  
  await supabase.auth.signOut();

  return authData.user;
};
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registerUser, loginUser } from './authService';
import { supabase } from './supabaseClient';

// Mock the Supabase client entirely so this test never touches the network
// or requires real credentials — it's testing our validation logic only.
vi.mock('./supabaseClient', () => ({
  supabase: {
    auth: {
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
    from: vi.fn(),
  },
}));

describe('registerUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects passwords under 6 characters before making any network call', async () => {
    await expect(
      registerUser({
        email: 'test@example.com',
        password: '123',
        fullName: 'Test User',
        phone: '0700000000',
        role: 'tenant',
      })
    ).rejects.toThrow('Password must be at least 6 characters.');

    expect(supabase.auth.signUp).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address before making any network call', async () => {
    await expect(
      registerUser({
        email: 'not-an-email',
        password: 'password123',
        fullName: 'Test User',
        phone: '0700000000',
        role: 'tenant',
      })
    ).rejects.toThrow('Please enter a valid email address.');

    expect(supabase.auth.signUp).not.toHaveBeenCalled();
  });

  it('rejects registration when the phone number is already taken', async () => {
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: { user_id: 'existing-user-id' }, error: null }),
    });

    await expect(
      registerUser({
        email: 'test@example.com',
        password: 'password123',
        fullName: 'Test User',
        phone: '0700000000',
        role: 'tenant',
      })
    ).rejects.toThrow('An account with that phone number already exists.');

    expect(supabase.auth.signUp).not.toHaveBeenCalled();
  });
});

describe('loginUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws a generic error message when credentials are wrong, without leaking which part failed', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: null,
      error: { message: 'Invalid login credentials' },
    });

    await expect(loginUser('test@example.com', 'wrongpassword')).rejects.toThrow(
      'The username or password you entered is incorrect. Please try again.'
    );
  });

  it('defaults role to tenant when the profile lookup fails after a successful login', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'user-123' } },
      error: null,
    });

    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { message: 'Row not found' } }),
    });

    const result = await loginUser('test@example.com', 'password123');

    expect(result.role).toBe('tenant');
  });

  it('returns the real role from the profile row when the lookup succeeds', async () => {
    supabase.auth.signInWithPassword.mockResolvedValue({
      data: { user: { id: 'user-123' } },
      error: null,
    });

    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: { role: 'landlord' }, error: null }),
    });

    const result = await loginUser('test@example.com', 'password123');

    expect(result.role).toBe('landlord');
  });
});
import { describe, it, expect, vi } from 'vitest';
import { registerUser } from './authService';

// Mock the Supabase client entirely so this test never touches the network
// or requires real credentials — it's testing our validation logic only.
vi.mock('./supabaseClient', () => ({
  supabase: {
    auth: {
      signUp: vi.fn(),
    },
    from: vi.fn(),
  },
}));

describe('registerUser', () => {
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
  });
});
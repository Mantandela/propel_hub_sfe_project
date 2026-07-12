import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useTours } from './useTours';
import { supabase } from '../utils/supabaseClient';

// Mock the Supabase client entirely so this test never touches the network.
vi.mock('../utils/supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

function mockToursAndUsersTables({ tours, profiles }) {
  const eqSpy = vi.fn().mockReturnThis();

  const toursTable = {
    select: vi.fn().mockReturnThis(),
    eq: eqSpy,
    order: vi.fn().mockResolvedValue({ data: tours, error: null }),
  };

  const usersTable = {
    select: vi.fn().mockReturnThis(),
    in: vi.fn().mockResolvedValue({ data: profiles, error: null }),
  };

  supabase.from.mockImplementation((table) => (table === 'tours' ? toursTable : usersTable));

  return { eqSpy };
}

describe('useTours', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters by landlord_id and resolves the tenant as the other party when role is landlord', async () => {
    const { eqSpy } = mockToursAndUsersTables({
      tours: [{ tour_id: 't1', tenant_id: 'tenant-1', landlord_id: 'landlord-1', listings: {} }],
      profiles: [{ user_id: 'tenant-1', user_name: 'Test Tenant', email: 'tenant@test.com' }],
    });

    const { result } = renderHook(() => useTours({ userId: 'landlord-1', role: 'landlord' }));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(eqSpy).toHaveBeenCalledWith('landlord_id', 'landlord-1');
    expect(result.current.tours[0].otherParty.user_name).toBe('Test Tenant');
  });

  it('filters by tenant_id and resolves the landlord as the other party when role is tenant', async () => {
    const { eqSpy } = mockToursAndUsersTables({
      tours: [{ tour_id: 't2', tenant_id: 'tenant-1', landlord_id: 'landlord-1', listings: {} }],
      profiles: [{ user_id: 'landlord-1', user_name: 'Test Landlord', email: 'landlord@test.com' }],
    });

    const { result } = renderHook(() => useTours({ userId: 'tenant-1', role: 'tenant' }));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(eqSpy).toHaveBeenCalledWith('tenant_id', 'tenant-1');
    expect(result.current.tours[0].otherParty.user_name).toBe('Test Landlord');
  });

  it('does not fetch anything when userId is missing', async () => {
    const { result } = renderHook(() => useTours({ userId: undefined, role: 'tenant' }));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(supabase.from).not.toHaveBeenCalled();
    expect(result.current.tours).toEqual([]);
  });
});

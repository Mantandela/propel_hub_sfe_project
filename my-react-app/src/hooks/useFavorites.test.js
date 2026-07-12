import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useFavorites } from './useFavorites';
import { supabase } from '../utils/supabaseClient';

// Mock the Supabase client entirely so this test never touches the network.
vi.mock('../utils/supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

const EXISTING_FAVORITE = {
  favorite_id: 'fav-1',
  listing_id: 'listing-1',
  listings: { listing_id: 'listing-1', title: 'Existing Favorite' },
};

function createFavoritesTableMock({ initialData = [], deleteResult = { error: null }, insertResult } = {}) {
  return {
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        order: vi.fn().mockResolvedValue({ data: initialData, error: null }),
      })),
    })),
    delete: vi.fn(() => ({
      eq: vi.fn().mockResolvedValue(deleteResult),
    })),
    insert: vi.fn(() => ({
      select: vi.fn().mockResolvedValue(insertResult),
    })),
  };
}

describe('useFavorites', () => {
  it('loads the current favorites for a user on mount', async () => {
    supabase.from.mockReturnValue(createFavoritesTableMock({ initialData: [EXISTING_FAVORITE] }));

    const { result } = renderHook(() => useFavorites('user-1'));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.favoriteIds.has('listing-1')).toBe(true);
    expect(result.current.favoriteListings).toHaveLength(1);
    expect(result.current.favoriteListings[0].title).toBe('Existing Favorite');
  });

  it('removes a listing from favorites when toggled while already favorited', async () => {
    const tableMock = createFavoritesTableMock({ initialData: [EXISTING_FAVORITE] });
    supabase.from.mockReturnValue(tableMock);

    const { result } = renderHook(() => useFavorites('user-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.toggleFavorite('listing-1');
    });

    expect(tableMock.delete).toHaveBeenCalled();
    expect(result.current.favoriteIds.has('listing-1')).toBe(false);
  });

  it('adds a listing to favorites when toggled while not yet favorited', async () => {
    const newFavorite = {
      favorite_id: 'fav-2',
      listing_id: 'listing-2',
      listings: { listing_id: 'listing-2', title: 'New Favorite' },
    };
    const tableMock = createFavoritesTableMock({
      initialData: [],
      insertResult: { data: [newFavorite], error: null },
    });
    supabase.from.mockReturnValue(tableMock);

    const { result } = renderHook(() => useFavorites('user-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.toggleFavorite('listing-2');
    });

    expect(tableMock.insert).toHaveBeenCalledWith([{ user_id: 'user-1', listing_id: 'listing-2' }]);
    expect(result.current.favoriteIds.has('listing-2')).toBe(true);
    expect(result.current.favoriteListings[0].title).toBe('New Favorite');
  });

  it('does nothing when toggled without a signed-in user', async () => {
    supabase.from.mockReturnValue(createFavoritesTableMock({ initialData: [] }));

    const { result } = renderHook(() => useFavorites(undefined));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.toggleFavorite('listing-1');
    });

    expect(result.current.favoriteIds.size).toBe(0);
  });
});

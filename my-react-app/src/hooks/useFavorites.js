import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';

/**
 * Tracks and toggles a tenant's saved listings.
 * Returns { favoriteListings, favoriteIds, loading, toggleFavorite }.
 */
export function useFavorites(userId) {
  const [favorites, setFavorites] = useState([]); // [{ favorite_id, listing_id, listings }]
  const [loading, setLoading] = useState(true);

  const fetchFavorites = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('favorites')
      .select('favorite_id, listing_id, listings(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching favorites:', error.message);
    } else {
      setFavorites(data || []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load favorites on mount / when the user changes
    fetchFavorites();
  }, [fetchFavorites]);

  const favoriteIds = new Set(favorites.map((f) => f.listing_id));

  const toggleFavorite = async (listingId) => {
    if (!userId) return;

    if (favoriteIds.has(listingId)) {
      const existing = favorites.find((f) => f.listing_id === listingId);
      const { error } = await supabase.from('favorites').delete().eq('favorite_id', existing.favorite_id);
      if (!error) setFavorites((prev) => prev.filter((f) => f.listing_id !== listingId));
      return;
    }

    const { data, error } = await supabase
      .from('favorites')
      .insert([{ user_id: userId, listing_id: listingId }])
      .select('favorite_id, listing_id, listings(*)');

    if (!error && data?.[0]) {
      setFavorites((prev) => [data[0], ...prev]);
    }
  };

  return {
    favoriteListings: favorites.map((f) => f.listings).filter(Boolean),
    favoriteIds,
    loading,
    toggleFavorite,
  };
}

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';

/**
 * Fetches active listings from Supabase.
 * Returns { listings, loading, errorMsg, refetch }.
 */
export function useListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);

      const { data, error } = await supabase
        .from('listings')
        .select('listing_id, owner_id, title, description, rent_amount, location, property_type, is_furnished, status, images, created_at');

      if (error) throw error;
      setListings(data || []);
    } catch (err) {
      console.error('Error retrieving listings from DB:', err.message);
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  return { listings, loading, errorMsg, refetch: fetchListings };
}
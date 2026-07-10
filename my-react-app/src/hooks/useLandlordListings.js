import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';

/**
 * Fetches the listings owned by a specific landlord, plus mutation helpers
 * for updating a listing's status and deleting a listing.
 * Returns { listings, loading, errorMsg, refetch, updateStatus, deleteListing }.
 */
export function useLandlordListings(ownerId) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchListings = useCallback(async () => {
    if (!ownerId) return;

    try {
      setLoading(true);
      setErrorMsg(null);

      const { data, error } = await supabase
        .from('listings')
        .select(
          'listing_id, owner_id, title, description, rent_amount, deposit_amount, location, property_type, bedrooms, bathrooms, square_feet, transit_notes, amenities, is_furnished, status, approval_status, images, created_at'
        )
        .eq('owner_id', ownerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setListings(data || []);
    } catch (err) {
      console.error('Error retrieving landlord listings from DB:', err.message);
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load listings on mount / when the owner changes
    fetchListings();
  }, [fetchListings]);

  const updateStatus = async (listingId, status) => {
    const { error } = await supabase.from('listings').update({ status }).eq('listing_id', listingId);
    if (error) {
      console.error('Failed to update listing status:', error.message);
      return { error };
    }
    setListings((prev) => prev.map((l) => (l.listing_id === listingId ? { ...l, status } : l)));
    return { error: null };
  };

  const deleteListing = async (listingId) => {
    const { error } = await supabase.from('listings').delete().eq('listing_id', listingId);
    if (error) {
      console.error('Failed to delete listing:', error.message);
      return { error };
    }
    setListings((prev) => prev.filter((l) => l.listing_id !== listingId));
    return { error: null };
  };

  return { listings, loading, errorMsg, refetch: fetchListings, updateStatus, deleteListing };
}

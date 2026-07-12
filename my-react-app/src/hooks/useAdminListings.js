import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';

/**
 * Admin-only: fetches every listing on the platform (not scoped to a single
 * owner), with the owning landlord's name/email resolved via a follow-up
 * query -- same two-step pattern as useTours/useFavorites, since embedding
 * listings -> users isn't attempted elsewhere in this codebase and its FK
 * relationship isn't guaranteed to be registered the way PostgREST expects.
 *
 * Requires the admin RLS policies in
 * supabase/migrations/0006_admin_role_access.sql to be applied, otherwise
 * this silently returns only whatever the signed-in admin could already see
 * under the existing tenant/landlord policies.
 *
 * Returns { listings, loading, errorMsg, refetch, setApprovalStatus, deleteListing }.
 */
export function useAdminListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from('listings')
      .select(
        'listing_id, owner_id, title, description, rent_amount, location, property_type, bedrooms, bathrooms, status, approval_status, images, created_at'
      )
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error retrieving all listings for admin:', error.message);
      setErrorMsg(error.message);
      setLoading(false);
      return;
    }

    const ownerIds = [...new Set((data || []).map((l) => l.owner_id))];
    let ownerMap = {};
    if (ownerIds.length > 0) {
      const { data: owners } = await supabase.from('users').select('user_id, user_name, email').in('user_id', ownerIds);
      ownerMap = Object.fromEntries((owners || []).map((o) => [o.user_id, o]));
    }

    setListings((data || []).map((l) => ({ ...l, owner: ownerMap[l.owner_id] || null })));
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load on mount
    fetchListings();
  }, [fetchListings]);

  const setApprovalStatus = async (listingId, approvalStatus) => {
    const { error } = await supabase.from('listings').update({ approval_status: approvalStatus }).eq('listing_id', listingId);
    if (error) {
      console.error('Failed to update approval status:', error.message);
      return { error };
    }
    setListings((prev) => prev.map((l) => (l.listing_id === listingId ? { ...l, approval_status: approvalStatus } : l)));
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

  return { listings, loading, errorMsg, refetch: fetchListings, setApprovalStatus, deleteListing };
}

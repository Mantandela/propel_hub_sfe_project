import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';

/**
 * Shared by the tenant's "My Bookings" tab and the landlord's "Tour
 * Bookings" tab -- same tours table, filtered by whichever side of the
 * booking `userId` is on.
 *
 * tours has two foreign keys into public.users (tenant_id, landlord_id),
 * which makes a single embedded PostgREST select ambiguous. Rather than
 * rely on guessing Postgres's auto-generated constraint names, this fetches
 * the "other party" profiles (name/email) in a separate follow-up query
 * and merges them in as `otherParty`.
 *
 * Returns { tours, loading, errorMsg, refetch, updateStatus }.
 */
export function useTours({ userId, role }) {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const filterColumn = role === 'landlord' ? 'landlord_id' : 'tenant_id';
  const otherPartyColumn = role === 'landlord' ? 'tenant_id' : 'landlord_id';

  const fetchTours = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from('tours')
      .select('tour_id, listing_id, tenant_id, landlord_id, tour_type, scheduled_at, status, notes, created_at, listings(title, location, images)')
      .eq(filterColumn, userId)
      .order('scheduled_at', { ascending: true });

    if (error) {
      console.error('Error fetching tours:', error.message);
      setErrorMsg(error.message);
      setLoading(false);
      return;
    }

    const otherPartyIds = [...new Set((data || []).map((t) => t[otherPartyColumn]))];
    let otherPartyMap = {};

    if (otherPartyIds.length > 0) {
      const { data: profiles } = await supabase.from('users').select('user_id, user_name, email').in('user_id', otherPartyIds);
      otherPartyMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p]));
    }

    setTours((data || []).map((t) => ({ ...t, otherParty: otherPartyMap[t[otherPartyColumn]] || null })));
    setLoading(false);
  }, [userId, filterColumn, otherPartyColumn]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load tours on mount / when the owner changes
    fetchTours();
  }, [fetchTours]);

  const updateStatus = async (tourId, status) => {
    const { error } = await supabase.from('tours').update({ status }).eq('tour_id', tourId);
    if (error) {
      console.error('Failed to update tour status:', error.message);
      return { error };
    }
    setTours((prev) => prev.map((t) => (t.tour_id === tourId ? { ...t, status } : t)));
    return { error: null };
  };

  return { tours, loading, errorMsg, refetch: fetchTours, updateStatus };
}

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';

/**
 * Admin-only: fetches every tour booking on the platform, with both the
 * tenant's and landlord's names attached (unlike useTours, which only
 * resolves the "other party" relative to a single logged-in user, since an
 * admin needs to see both sides of each booking at once).
 *
 * Requires the admin RLS policies in
 * supabase/migrations/0006_admin_role_access.sql to be applied.
 *
 * Returns { tours, loading, errorMsg, refetch, forceCancel }.
 */
export function useAdminTours() {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchTours = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from('tours')
      .select('tour_id, listing_id, tenant_id, landlord_id, tour_type, scheduled_at, status, notes, created_at, listings(title, location, images)')
      .order('scheduled_at', { ascending: true });

    if (error) {
      console.error('Error fetching all tours for admin:', error.message);
      setErrorMsg(error.message);
      setLoading(false);
      return;
    }

    const partyIds = [...new Set((data || []).flatMap((t) => [t.tenant_id, t.landlord_id]))];
    let profileMap = {};
    if (partyIds.length > 0) {
      const { data: profiles } = await supabase.from('users').select('user_id, user_name, email').in('user_id', partyIds);
      profileMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p]));
    }

    setTours(
      (data || []).map((t) => ({
        ...t,
        tenant: profileMap[t.tenant_id] || null,
        landlord: profileMap[t.landlord_id] || null,
      }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: load on mount
    fetchTours();
  }, [fetchTours]);

  const forceCancel = async (tourId) => {
    const { error } = await supabase.from('tours').update({ status: 'cancelled' }).eq('tour_id', tourId);
    if (error) {
      console.error('Failed to force-cancel tour:', error.message);
      return { error };
    }
    setTours((prev) => prev.map((t) => (t.tour_id === tourId ? { ...t, status: 'cancelled' } : t)));
    return { error: null };
  };

  return { tours, loading, errorMsg, refetch: fetchTours, forceCancel };
}

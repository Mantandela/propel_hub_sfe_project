import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';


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

import { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';

function timeAgo(dateString) {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Deliberately NOT a fabricated audit log -- there's no audit_log table in
 * this schema, and inventing log lines (e.g. "user granted developer
 * status") would just be fake data dressed up as a security feature. This
 * shows real numbers and a real recency-sorted feed derived from listings
 * and tours that were already loaded by AdminDashboard.
 */
function AdminActivityPanel({ listings, tours }) {
  const [totalUsers, setTotalUsers] = useState(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .then(({ count }) => {
        if (!cancelled) setTotalUsers(count);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pendingCount = listings.filter((l) => l.approval_status === 'pending').length;

  const activity = [
    ...listings.map((l) => ({
      id: `listing-${l.listing_id}`,
      timestamp: l.created_at,
      text: `New listing "${l.title}" submitted by ${l.owner?.user_name || l.owner?.email || 'an owner'}.`,
    })),
    ...tours.map((t) => ({
      id: `tour-${t.tour_id}`,
      timestamp: t.created_at,
      text: `Tour requested for "${t.listings?.title || 'a listing'}" (currently ${t.status}).`,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 12);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-1">Operational Parameters</h3>
        <p className="text-xs text-slate-400 mb-4">Live counts pulled directly from the database.</p>
        <dl className="space-y-3 text-xs">
          <div className="flex justify-between items-center">
            <dt className="text-slate-500">Total Platform Users</dt>
            <dd className="font-bold text-slate-900">{totalUsers ?? '…'}</dd>
          </div>
          <div className="flex justify-between items-center">
            <dt className="text-slate-500">Total Listed Properties</dt>
            <dd className="font-bold text-slate-900">{listings.length}</dd>
          </div>
          <div className="flex justify-between items-center">
            <dt className="text-slate-500">Pending Approval Backlog</dt>
            <dd className={`font-bold ${pendingCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>{pendingCount} properties</dd>
          </div>
          <div className="flex justify-between items-center">
            <dt className="text-slate-500">Total Tour Requests</dt>
            <dd className="font-bold text-slate-900">{tours.length}</dd>
          </div>
        </dl>
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-1">Recent Platform Activity</h3>
        <p className="text-xs text-slate-400 mb-4">Newest listings and tour requests, most recent first.</p>
        {activity.length === 0 ? (
          <p className="text-xs text-slate-400">No recent activity yet.</p>
        ) : (
          <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {activity.map((item) => (
              <li key={item.id} className="text-[11px] text-slate-600 leading-relaxed border-b border-slate-50 pb-2.5 last:border-b-0">
                <span className="text-slate-400">{timeAgo(item.timestamp)}</span> — {item.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default AdminActivityPanel;

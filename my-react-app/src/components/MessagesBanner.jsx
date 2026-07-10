import { MessageSquare } from 'lucide-react';

/**
 * Shared header banner for the Messages tab, used identically by
 * TenantDashboard and LandlordDashboard so both sides of a conversation
 * see the same page treatment instead of the stat-card row.
 */
function MessagesBanner() {
  return (
    <div className="bg-linear-to-r from-blue-600 to-indigo-700 rounded-2xl p-5 text-white flex items-center gap-3 shadow-sm">
      <div className="bg-white/15 p-2.5 rounded-xl shrink-0">
        <MessageSquare className="w-4 h-4" />
      </div>
      <div>
        <h3 className="text-sm font-bold">Direct Messages</h3>
        <p className="text-[11px] text-blue-100">No broker in the middle — chat directly, in real time.</p>
      </div>
    </div>
  );
}

export default MessagesBanner;

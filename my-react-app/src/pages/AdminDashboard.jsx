import { useState, useEffect } from 'react';
import { ShieldCheck, Building2, CalendarClock, Activity } from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import AdminOverview from '../components/AdminOverview';
import AdminListingsApprovals from '../components/AdminListingsApprovals';
import AdminPropertyDatabase from '../components/AdminPropertyDatabase';
import AdminToursOverride from '../components/AdminToursOverride';
import AdminActivityPanel from '../components/AdminActivityPanel';
import { useAdminListings } from '../hooks/useAdminListings';
import { useAdminTours } from '../hooks/useAdminTours';
import { supabase } from '../utils/supabaseClient';

const TABS = [
  { key: 'approvals', navLabel: 'Review Approvals', tabLabel: 'Listings Approvals', icon: ShieldCheck },
  { key: 'database', navLabel: 'Property Database', tabLabel: 'Live Property Database', icon: Building2 },
  { key: 'tours', navLabel: 'Tour Override', tabLabel: 'Scheduled Tours Override', icon: CalendarClock },
  { key: 'activity', navLabel: 'System Logs', tabLabel: 'System Platform Logs', icon: Activity },
];

function AdminDashboard({ sessionUser, userName }) {
  const [activeTab, setActiveTab] = useState('approvals');
  const [conversationCount, setConversationCount] = useState(0);
  const { listings, loading: listingsLoading, errorMsg: listingsError, setApprovalStatus, deleteListing } = useAdminListings();
  const { tours, loading: toursLoading, errorMsg: toursError, forceCancel } = useAdminTours();

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('messages')
      .select('sender_id, receiver_id')
      .then(({ data }) => {
        if (cancelled || !data) return;
        // Count distinct unordered (sender, receiver) pairs as "conversations" --
        // only touches the two ID columns, never message content.
        const pairs = new Set(data.map((m) => [m.sender_id, m.receiver_id].sort().join('::')));
        setConversationCount(pairs.size);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pendingCount = listings.filter((l) => l.approval_status === 'pending').length;

  const navItems = TABS.map(({ key, navLabel, icon }) => ({
    key,
    label: navLabel,
    icon,
    badge: key === 'approvals' ? pendingCount : undefined,
  }));

  return (
    <div className="min-h-screen w-full flex bg-[#f8fafc] text-slate-800 font-sans">
      <DashboardSidebar
        navItems={navItems}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sessionUser={sessionUser}
        userName={userName}
        roleLabel="Admin Account"
        activeAccent="bg-red-600 shadow-red-600/30"
      />

      <main className="flex-1 flex flex-col overflow-y-auto h-screen p-8">
        <header className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-red-600" /> Administration Panel
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Access operational summaries, manage listed houses, approve pending properties, and track platform activities.
            </p>
          </div>
          <div className="bg-white border border-slate-200 px-3 py-1 rounded-full text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Role: Admin
          </div>
        </header>

        <div className="space-y-6">
          <AdminOverview listings={listings} tours={tours} conversationCount={conversationCount} />

          <div className="flex gap-6 border-b border-slate-200">
            {TABS.map(({ key, tabLabel, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-1.5 pb-3 text-xs font-bold transition-colors border-b-2 -mb-px ${
                  activeTab === key ? 'text-red-600 border-red-600' : 'text-slate-500 border-transparent hover:text-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tabLabel}
                {key === 'approvals' && ` (${pendingCount})`}
              </button>
            ))}
          </div>

          {activeTab === 'approvals' && (
            <AdminListingsApprovals listings={listings} loading={listingsLoading} errorMsg={listingsError} setApprovalStatus={setApprovalStatus} />
          )}

          {activeTab === 'database' && (
            <AdminPropertyDatabase listings={listings} loading={listingsLoading} errorMsg={listingsError} deleteListing={deleteListing} />
          )}

          {activeTab === 'tours' && (
            <AdminToursOverride tours={tours} loading={toursLoading} errorMsg={toursError} forceCancel={forceCancel} />
          )}

          {activeTab === 'activity' && <AdminActivityPanel listings={listings} tours={tours} />}
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;

import { useState, useEffect } from 'react';
import { UserCog, Building2, PlusCircle, CalendarClock, MessageSquare } from 'lucide-react';
import MessagesView from './MessagesView';
import DashboardSidebar from '../components/DashboardSidebar';
import LandlordOverview from '../components/LandlordOverview';
import ManageProperties from '../components/ManageProperties';
import UploadProperty from '../components/UploadProperty';
import MessagesBanner from '../components/MessagesBanner';
import TourBookingsList from '../components/TourBookingsList';
import { useLandlordListings } from '../hooks/useLandlordListings';
import { useTours } from '../hooks/useTours';
import { supabase } from '../utils/supabaseClient';

const TABS = [
  { key: 'manage', navLabel: 'Manage Houses', tabLabel: 'Manage Properties', icon: Building2 },
  { key: 'upload', navLabel: 'Upload Property', tabLabel: 'Upload New Property', icon: PlusCircle },
  { key: 'bookings', navLabel: 'Tour Bookings', tabLabel: 'Tenant Tour Bookings', icon: CalendarClock },
  { key: 'messages', navLabel: 'Tenant Chats', tabLabel: 'Messages with Tenants', icon: MessageSquare },
];

function LandlordDashboard({ sessionUser, userName }) {
  const [activeTab, setActiveTab] = useState('manage');
  const [unreadCount, setUnreadCount] = useState(0);
  const { listings, loading, errorMsg, refetch, updateStatus, deleteListing } = useLandlordListings(sessionUser?.id);
  const { tours, loading: toursLoading, errorMsg: toursError, updateStatus: updateTourStatus } = useTours({
    userId: sessionUser?.id,
    role: 'landlord',
  });

  useEffect(() => {
    if (!sessionUser?.id) return;

    const loadUnreadCount = async () => {
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', sessionUser.id)
        .eq('is_read', false);
      setUnreadCount(count || 0);
    };

    loadUnreadCount();
  }, [sessionUser?.id, activeTab]);

  const navItems = TABS.map(({ key, navLabel, icon, ...rest }) => ({
    key,
    label: navLabel,
    icon,
    badge: key === 'messages' ? unreadCount : undefined,
    ...rest,
  }));

  return (
    <div className="min-h-screen w-full flex bg-[#f8fafc] text-slate-800 font-sans">
      <DashboardSidebar
        navItems={navItems}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sessionUser={sessionUser}
        userName={userName}
        roleLabel="Owner Account"
        activeAccent="bg-emerald-600 shadow-emerald-600/30"
      />

      <main className="flex-1 flex flex-col overflow-y-auto h-screen p-8">
        <header className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <UserCog className="w-5 h-5 text-emerald-600" /> Landlord Workspace
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Welcome back, Landlord. Review tenant inquiries, accept scheduled tours, or list brand-new rentals.
            </p>
          </div>
          <div className="bg-white border border-slate-200 px-3 py-1 rounded-full text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Role: Owner
          </div>
        </header>

        <div className="space-y-6">
          {(activeTab === 'manage' || activeTab === 'bookings') && <LandlordOverview listings={listings} tours={tours} />}

          <div className="flex gap-6 border-b border-slate-200">
            {TABS.map(({ key, tabLabel, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-1.5 pb-3 text-xs font-bold transition-colors border-b-2 -mb-px ${
                  activeTab === key ? 'text-blue-600 border-blue-600' : 'text-slate-500 border-transparent hover:text-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tabLabel}
              </button>
            ))}
          </div>

          {activeTab === 'manage' && (
            <ManageProperties
              listings={listings}
              loading={loading}
              errorMsg={errorMsg}
              updateStatus={updateStatus}
              deleteListing={deleteListing}
            />
          )}

          {activeTab === 'upload' && <UploadProperty ownerId={sessionUser?.id} onUploadSuccess={() => { refetch(); setActiveTab('manage'); }} />}

          {activeTab === 'bookings' && (
            <TourBookingsList
              tours={tours}
              loading={toursLoading}
              errorMsg={toursError}
              role="landlord"
              onUpdateStatus={updateTourStatus}
              title="Tenant Tour Requests"
              subtitle="Confirm or decline virtual and in-person tour requests for your properties."
              emptyLabel="No tour requests yet. They'll show up here as tenants request them from Messages."
            />
          )}

          {activeTab === 'messages' && (
            sessionUser ? (
              <div className="space-y-4">
                <MessagesBanner />
                <MessagesView currentUserId={sessionUser.id} userRole="landlord" />
              </div>
            ) : (
              <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-slate-400 text-xs">
                🔒 Session unavailable. Please return to the application authentication gate to sign in.
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}

export default LandlordDashboard;

import { useState } from 'react';
import MessagesView from './MessagesView';
import DashboardSidebar from '../components/DashboardSidebar';
import ListingCard from '../components/ListingCard';
import ListingDetailsModal from '../components/ListingDetailsModal';
import MessagesBanner from '../components/MessagesBanner';
import TourBookingsList from '../components/TourBookingsList';
import { useListings } from '../hooks/useListings';
import { useListingFilters } from '../hooks/useListingFilters';
import { useFavorites } from '../hooks/useFavorites';
import { useTours } from '../hooks/useTours';
import { PROPERTY_TYPES } from '../constants/propertyTypes';
import { Compass, MessageSquare, Calendar, Heart, Search, SlidersHorizontal } from 'lucide-react';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: Compass },
  { key: 'messages', label: 'Messages', icon: MessageSquare },
  { key: 'bookings', label: 'My Bookings', icon: Calendar },
  { key: 'favorites', label: 'Favorites', icon: Heart },
];

const TAB_TITLES = {
  dashboard: 'Dashboard Overview',
  messages: 'My Communications',
  bookings: 'My Bookings & Schedules',
  favorites: 'Saved Properties',
};

function TenantDashboard({ sessionUser, userName }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [pendingChatRequest, setPendingChatRequest] = useState(null);
  const [viewingListing, setViewingListing] = useState(null);
  const { listings, loading, errorMsg } = useListings();
  const {
    searchQuery,
    setSearchQuery,
    selectedType,
    setSelectedType,
    maxRent,
    setMaxRent,
    filterFurnished,
    setFilterFurnished,
    resetFilters,
    filteredListings,
  } = useListingFilters(listings);
  const { favoriteListings, favoriteIds, loading: favoritesLoading, toggleFavorite } = useFavorites(sessionUser?.id);
  const { tours, loading: toursLoading, errorMsg: toursError, updateStatus: updateTourStatus, refetch: refetchTours } = useTours({
    userId: sessionUser?.id,
    role: 'tenant',
  });

  // "Contact Agent" on a listing card jumps straight into a conversation
  // with that listing's owner, prefilled with the listing so Schedule Tour
  // (which needs a listing_id) has something to attach to.
  const handleContact = (listing) => {
    setPendingChatRequest({ partnerId: listing.owner_id, listingId: listing.listing_id, requestedAt: Date.now() });
    setActiveTab('messages');
    setViewingListing(null);
  };

  return (
    <div className="min-h-screen w-full flex bg-[#f8fafc] text-slate-800 font-sans">
      <DashboardSidebar
        navItems={NAV_ITEMS}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sessionUser={sessionUser}
        userName={userName}
        roleLabel="Tenant Account"
      />

      <main className="flex-1 flex flex-col overflow-y-auto h-screen p-8">
        <header className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">{TAB_TITLES[activeTab]}</h1>
            <p className="text-xs text-slate-400 mt-0.5">Welcome back. Here is your renting and finder workspace overview.</p>
          </div>
          <div className="bg-white border border-slate-200 px-3 py-1 rounded-full text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Role: Tenant
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="bg-[#1e293b] rounded-3xl p-8 text-white relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
              <div className="space-y-3 z-10 max-w-xl">
                <span className="bg-blue-600/20 border border-blue-500/30 text-blue-400 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase">
                  Propel Hub Systems
                </span>
                <h2 className="text-2xl font-bold tracking-tight leading-tight">Propelling tenants to their perfect home</h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Find premium listings and apartments matched precisely to your budget and preferences.
                </p>
              </div>
              <div className="flex gap-3 shrink-0 z-10">
                <button className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-md">
                  Start Browsing
                </button>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-6 items-start">
              <div className="w-full lg:w-64 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm space-y-4 shrink-0">
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Filter Units</h3>
                  </div>
                  <button onClick={resetFilters} className="text-[10px] font-bold text-blue-600 hover:underline">
                    Reset
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Search Keyword</label>
                  <div className="relative flex items-center">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search listings..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 pl-8 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Property Type</label>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option>All Types</option>
                    {PROPERTY_TYPES.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <span>Max Monthly Rent</span>
                    <span className="text-blue-600">Ksh {maxRent.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min="10000"
                    max="300000"
                    step="5000"
                    value={maxRent}
                    onChange={(e) => setMaxRent(Number(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Furnishing Status</label>
                  <div className="flex flex-col gap-1 text-xs text-slate-600">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="furnished" checked={filterFurnished === 'all'} onChange={() => setFilterFurnished('all')} />
                      <span>Show All</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="furnished" checked={filterFurnished === 'furnished'} onChange={() => setFilterFurnished('furnished')} />
                      <span>Furnished Only</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="furnished" checked={filterFurnished === 'unfurnished'} onChange={() => setFilterFurnished('unfurnished')} />
                      <span>Unfurnished Only</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex-1 w-full space-y-4">
                {loading ? (
                  <div className="text-center py-12 text-slate-400 text-xs font-medium">Syncing live active listings...</div>
                ) : errorMsg ? (
                  <div className="bg-red-50 text-red-600 p-4 rounded-xl text-xs font-medium">Failed to get live listings: {errorMsg}</div>
                ) : filteredListings.length === 0 ? (
                  <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center text-slate-400 text-xs">
                    No active property matches found matching your filters.
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-semibold text-slate-500">
                      Showing <span className="text-slate-900 font-bold">{filteredListings.length} units</span> loaded from database.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredListings.map((apt) => (
                        <ListingCard
                          key={apt.listing_id}
                          listing={apt}
                          onContact={handleContact}
                          onViewDetails={setViewingListing}
                          isFavorited={favoriteIds.has(apt.listing_id)}
                          onToggleFavorite={toggleFavorite}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'messages' && (
          sessionUser ? (
            <div className="space-y-4">
              <MessagesBanner />
              <MessagesView
                currentUserId={sessionUser.id}
                userRole="tenant"
                openChatRequest={pendingChatRequest}
                onTourScheduled={refetchTours}
              />
            </div>
          ) : (
            <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center text-slate-400 text-xs">
              🔒 Session unavailable. Please return to the application authentication gate to sign in.
            </div>
          )
        )}

        {activeTab === 'bookings' && (
          <TourBookingsList
            tours={tours}
            loading={toursLoading}
            errorMsg={toursError}
            role="tenant"
            onUpdateStatus={updateTourStatus}
            title="My Scheduled Tours"
            subtitle="Virtual and in-person tour requests you've sent to landlords."
            emptyLabel="No tours scheduled yet. Message a landlord about a listing to request one."
          />
        )}

        {activeTab === 'favorites' && (
          favoritesLoading ? (
            <div className="text-center py-12 text-slate-400 text-xs font-medium">Loading saved properties...</div>
          ) : favoriteListings.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-2xl p-12 text-center text-slate-400 text-xs">
              No saved properties yet. Tap the heart on any listing to save it here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {favoriteListings.map((listing) => (
                <ListingCard
                  key={listing.listing_id}
                  listing={listing}
                  onContact={handleContact}
                  onViewDetails={setViewingListing}
                  isFavorited
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )
        )}
      </main>

      <ListingDetailsModal listing={viewingListing} onClose={() => setViewingListing(null)} onContact={handleContact} />
    </div>
  );
}

export default TenantDashboard;
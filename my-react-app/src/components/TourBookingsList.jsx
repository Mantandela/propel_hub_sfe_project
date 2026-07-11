import { ImageOff, Video, MapPinned, Check, X, Ban, Clock } from 'lucide-react';

const STATUS_META = {
  pending: { label: 'Pending', badge: 'bg-amber-50 text-amber-700' },
  confirmed: { label: 'Confirmed', badge: 'bg-emerald-50 text-emerald-700' },
  declined: { label: 'Declined', badge: 'bg-red-50 text-red-700' },
  cancelled: { label: 'Cancelled', badge: 'bg-slate-100 text-slate-500' },
  completed: { label: 'Completed', badge: 'bg-blue-50 text-blue-700' },
};

function formatScheduledAt(value) {
  return new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

/**
 * Shared by the tenant's "My Bookings" tab and the landlord's "Tour
 * Bookings" tab. Both read from the same tours table via useTours; only the
 * available actions differ (landlord confirms/declines, tenant cancels).
 */
function TourBookingsList({ tours, loading, errorMsg, role, onUpdateStatus, title, subtitle, emptyLabel }) {
  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm">
      <div className="p-5 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs font-medium">Loading tour schedule...</div>
      ) : errorMsg ? (
        <div className="m-5 bg-red-50 text-red-600 p-4 rounded-xl text-xs font-medium">Failed to load tours: {errorMsg}</div>
      ) : tours.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">{emptyLabel}</div>
      ) : (
        <div className="divide-y divide-slate-50">
          {tours.map((tour) => {
            const statusMeta = STATUS_META[tour.status] || STATUS_META.pending;
            const TourTypeIcon = tour.tour_type === 'virtual' ? Video : MapPinned;

            return (
              <div key={tour.tour_id} className="p-5 flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                  {tour.listings?.images?.length > 0 ? (
                    <img src={tour.listings.images[0]} alt={tour.listings.title} className="w-full h-full object-cover" />
                  ) : (
                    <ImageOff className="w-4 h-4 text-slate-300" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{tour.listings?.title || 'Listing removed'}</p>
                  <p className="text-[11px] text-slate-400 truncate">{tour.listings?.location}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <TourTypeIcon className="w-3 h-3" /> {tour.tour_type === 'virtual' ? 'Virtual' : 'In-Person'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {formatScheduledAt(tour.scheduled_at)}
                    </span>
                  </div>
                  {tour.otherParty && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      {role === 'landlord' ? 'Tenant' : 'Landlord'}: {tour.otherParty.user_name || tour.otherParty.email}
                    </p>
                  )}
                  {tour.notes && <p className="text-[11px] text-slate-500 italic mt-1 line-clamp-2">"{tour.notes}"</p>}
                </div>

                <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold ${statusMeta.badge}`}>{statusMeta.label}</span>

                <div className="flex items-center gap-1.5 shrink-0">
                  {role === 'landlord' && tour.status === 'pending' && (
                    <>
                      <button
                        onClick={() => onUpdateStatus(tour.tour_id, 'confirmed')}
                        title="Confirm tour"
                        className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onUpdateStatus(tour.tour_id, 'declined')}
                        title="Decline tour"
                        className="w-7 h-7 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  {role === 'tenant' && (tour.status === 'pending' || tour.status === 'confirmed') && (
                    <button
                      onClick={() => onUpdateStatus(tour.tour_id, 'cancelled')}
                      title="Cancel tour"
                      className="w-7 h-7 rounded-lg bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-600 flex items-center justify-center"
                    >
                      <Ban className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TourBookingsList;

import { ImageOff, Video, MapPinned, Ban, Clock, CalendarClock } from 'lucide-react';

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
 * Platform-wide tour tracker. Unlike TourBookingsList (tenant/landlord
 * views, scoped to one side of a booking), this shows both parties on every
 * row and only offers one action: force-cancel, for resolving
 * double-bookings or disputes -- it doesn't confirm/decline on a landlord's
 * behalf, since that's their call, not the platform's.
 */
function AdminToursOverride({ tours, loading, errorMsg, forceCancel }) {
  const handleForceCancel = async (tour) => {
    const confirmed = window.confirm(
      `Force-cancel this tour for "${tour.listings?.title || 'this listing'}"? Both parties will see it as cancelled.`
    );
    if (!confirmed) return;
    await forceCancel(tour.tour_id);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm">
      <div className="p-5 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">Master Scheduled Tours Tracker</h3>
        <p className="text-xs text-slate-400 mt-0.5">
          System override dashboard for scheduled visits. Force-cancel a tour to resolve a double-booking.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs font-medium">Loading platform tour schedule...</div>
      ) : errorMsg ? (
        <div className="m-5 bg-red-50 text-red-600 p-4 rounded-xl text-xs font-medium">Failed to load tours: {errorMsg}</div>
      ) : tours.length === 0 ? (
        <div className="text-center py-16">
          <CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs text-slate-400">No active tour requests on the platform.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-50">
          {tours.map((tour) => {
            const statusMeta = STATUS_META[tour.status] || STATUS_META.pending;
            const TourTypeIcon = tour.tour_type === 'virtual' ? Video : MapPinned;
            const canForceCancel = tour.status === 'pending' || tour.status === 'confirmed';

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
                  <p className="text-[11px] text-slate-400 mt-1">
                    Tenant: {tour.tenant?.user_name || tour.tenant?.email || 'Unknown'} • Landlord:{' '}
                    {tour.landlord?.user_name || tour.landlord?.email || 'Unknown'}
                  </p>
                </div>

                <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold ${statusMeta.badge}`}>{statusMeta.label}</span>

                {canForceCancel && (
                  <button
                    onClick={() => handleForceCancel(tour)}
                    title="Force-cancel tour"
                    className="shrink-0 w-7 h-7 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminToursOverride;

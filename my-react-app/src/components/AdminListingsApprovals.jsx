import { CheckCircle2, XCircle, ImageOff, ShieldCheck } from 'lucide-react';

/**
 * Moderation queue for newly uploaded listings. Every listing starts with
 * approval_status = 'pending' (see supabase/migrations/0001_landlord_listing_details.sql)
 * -- this is the first UI that ever reads or changes that column.
 */
function AdminListingsApprovals({ listings, loading, errorMsg, setApprovalStatus }) {
  const pending = listings.filter((l) => l.approval_status === 'pending');

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm">
      <div className="p-5 border-b border-slate-100 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
        <div>
          <h3 className="text-sm font-bold text-slate-900">Pending Owner Listings Review</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Properties listed by landlords and owners must be vetted before release to tenants.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400 text-xs font-medium">Loading pending listings...</div>
      ) : errorMsg ? (
        <div className="m-5 bg-red-50 text-red-600 p-4 rounded-xl text-xs font-medium">Failed to load listings: {errorMsg}</div>
      ) : pending.length === 0 ? (
        <div className="text-center py-16">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">All caught up!</p>
          <p className="text-xs text-slate-400 mt-0.5">No property listings are currently pending approval.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-50">
          {pending.map((listing) => (
            <div key={listing.listing_id} className="p-5 flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                {listing.images?.length > 0 ? (
                  <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover" />
                ) : (
                  <ImageOff className="w-4 h-4 text-slate-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{listing.title}</p>
                <p className="text-[11px] text-slate-400 truncate">{listing.location}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Listed by {listing.owner?.user_name || listing.owner?.email || 'Unknown owner'} • Ksh{' '}
                  {Number(listing.rent_amount).toLocaleString()}/mo
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setApprovalStatus(listing.listing_id, 'approved')}
                  className="flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold px-3 py-2 rounded-lg transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  onClick={() => setApprovalStatus(listing.listing_id, 'rejected')}
                  className="flex items-center gap-1 bg-red-50 text-red-700 hover:bg-red-100 text-[11px] font-bold px-3 py-2 rounded-lg transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminListingsApprovals;

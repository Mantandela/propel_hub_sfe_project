import { ImageOff, Trash2, CheckCircle2, Wrench, KeyRound, Clock, XCircle } from 'lucide-react';

const AVAILABILITY_META = {
  available: { label: 'Available', badge: 'bg-emerald-50 text-emerald-700', icon: CheckCircle2 },
  rented: { label: 'Rented Out', badge: 'bg-blue-50 text-blue-700', icon: KeyRound },
  maintenance: { label: 'Under Maintenance', badge: 'bg-amber-50 text-amber-700', icon: Wrench },
};

const APPROVAL_META = {
  pending: { label: 'Pending Review', badge: 'bg-amber-50 text-amber-700', icon: Clock },
  approved: { label: 'Approved & Live', badge: 'bg-emerald-50 text-emerald-700', icon: CheckCircle2 },
  rejected: { label: 'Rejected', badge: 'bg-red-50 text-red-700', icon: XCircle },
};

function Badge({ meta }) {
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold ${meta.badge}`}>
      <Icon className="w-3 h-3" /> {meta.label}
    </span>
  );
}

/**
 * Landlord's own listings, with inline availability control and delete.
 * All data comes from useLandlordListings in LandlordDashboard, scoped to
 * the signed-in owner via owner_id.
 */
function ManageProperties({ listings, loading, errorMsg, updateStatus, deleteListing }) {
  const handleDelete = async (listing) => {
    const confirmed = window.confirm(`Remove "${listing.title}" from your listings? This can't be undone.`);
    if (!confirmed) return;
    await deleteListing(listing.listing_id);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm">
      <div className="p-5 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">Listed Rental Catalog</h3>
        <p className="text-xs text-slate-400 mt-0.5">Review existing properties, change availability state, or remove a listing.</p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs font-medium">Loading your properties...</div>
      ) : errorMsg ? (
        <div className="m-5 bg-red-50 text-red-600 p-4 rounded-xl text-xs font-medium">Failed to load your properties: {errorMsg}</div>
      ) : listings.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          You haven't listed any properties yet. Use "Upload New Property" to add your first unit.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="px-5 py-3">Property Details</th>
                <th className="px-5 py-3">Location &amp; Type</th>
                <th className="px-5 py-3">Rent (Monthly)</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Availability Control</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {listings.map((listing) => (
                <tr key={listing.listing_id} className="text-xs align-middle">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                        {listing.images?.length > 0 ? (
                          <img src={listing.images[0]} alt={listing.title} className="w-full h-full object-cover" />
                        ) : (
                          <ImageOff className="w-4 h-4 text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{listing.title}</p>
                        <p className="text-[10px] text-slate-400">
                          {listing.bedrooms ?? '–'} Beds • {listing.bathrooms ?? '–'} Baths • {listing.square_feet ?? '–'} SQFT
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-slate-700">{listing.location}</p>
                    <p className="text-[10px] text-slate-400">{listing.property_type}</p>
                  </td>
                  <td className="px-5 py-3 font-bold text-slate-900">Ksh {Number(listing.rent_amount).toLocaleString()}</td>
                  <td className="px-5 py-3">
                    <Badge meta={APPROVAL_META[listing.approval_status] || APPROVAL_META.pending} />
                  </td>
                  <td className="px-5 py-3">
                    <select
                      value={listing.status}
                      onChange={(e) => updateStatus(listing.listing_id, e.target.value)}
                      className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {Object.entries(AVAILABILITY_META).map(([value, meta]) => (
                        <option key={value} value={value}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => handleDelete(listing)}
                      title="Delete listing"
                      className="text-slate-300 hover:text-red-600 transition-colors p-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ManageProperties;

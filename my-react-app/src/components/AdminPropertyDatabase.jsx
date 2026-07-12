import { useState } from 'react';
import { Search, ImageOff, Trash2 } from 'lucide-react';

/**
 * Read-mostly directory of every listing on the platform, regardless of
 * approval/availability status or owner. Deliberately shows a real
 * approval_status badge instead of a star rating -- there's no reviews
 * table in this schema, so a rating column would just be fabricated data.
 */
function AdminPropertyDatabase({ listings, loading, errorMsg, deleteListing }) {
  const [query, setQuery] = useState('');

  const filtered = listings.filter((l) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      l.title?.toLowerCase().includes(q) ||
      l.location?.toLowerCase().includes(q) ||
      l.owner?.user_name?.toLowerCase().includes(q) ||
      l.owner?.email?.toLowerCase().includes(q)
    );
  });

  const handleDelete = async (listing) => {
    const confirmed = window.confirm(`Permanently remove "${listing.title}" from the platform? This can't be undone.`);
    if (!confirmed) return;
    await deleteListing(listing.listing_id);
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm">
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">General Real Estate Directory</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Directory of all {listings.length} propert{listings.length === 1 ? 'y' : 'ies'} registered on the platform.
          </p>
        </div>
        <div className="relative shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search live houses..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg py-2 pl-8 pr-3 w-full sm:w-56 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs font-medium">Loading property database...</div>
      ) : errorMsg ? (
        <div className="m-5 bg-red-50 text-red-600 p-4 rounded-xl text-xs font-medium">Failed to load listings: {errorMsg}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">No properties match your search.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="px-5 py-3">Listing Details</th>
                <th className="px-5 py-3">Assigned Agent</th>
                <th className="px-5 py-3">Rent (Monthly)</th>
                <th className="px-5 py-3">Approval Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((listing) => (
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
                        <p className="text-[10px] text-slate-400 truncate">
                          {listing.location} • {listing.property_type}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-slate-700">{listing.owner?.user_name || 'Unknown'}</p>
                    <p className="text-[10px] text-slate-400">{listing.owner?.email}</p>
                  </td>
                  <td className="px-5 py-3 font-bold text-slate-900">Ksh {Number(listing.rent_amount).toLocaleString()}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex px-2 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 capitalize">
                      {listing.approval_status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => handleDelete(listing)}
                      title="Remove listing"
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

export default AdminPropertyDatabase;

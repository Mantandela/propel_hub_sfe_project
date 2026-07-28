import { useState } from 'react';
import { X, MapPin, BedDouble, Bath, Ruler, Bus, BadgeCheck } from 'lucide-react';
import ListingLocationMap from './ListingLocationMap';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&auto=format&fit=crop&q=80';

function ListingDetailsModal({ listing, onClose, onContact }) {
  const [activeImage, setActiveImage] = useState(0);

  if (!listing) return null;

  const images = listing.images?.length > 0 ? listing.images : [FALLBACK_IMAGE];

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200">
        <div className="relative h-64 w-full bg-slate-100 shrink-0">
          <img src={images[activeImage]} alt={listing.title} className="w-full h-full object-cover" />
          <button
            onClick={onClose}
            className="absolute top-3 right-3 bg-slate-900/70 text-white rounded-full p-1.5 hover:bg-slate-900/90 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="absolute top-3 left-3 bg-white/90 text-slate-800 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs uppercase tracking-wide">
            {listing.status || 'Active'}
          </span>
          {images.length > 1 && (
            <div className="absolute bottom-3 left-3 flex gap-1.5">
              {images.map((img, index) => (
                <button
                  key={img + index}
                  onClick={() => setActiveImage(index)}
                  className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition-colors ${
                    activeImage === index ? 'border-blue-500' : 'border-white/60'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[9px] font-bold text-blue-600 uppercase tracking-wide block mb-1">{listing.property_type}</span>
              <h3 className="text-lg font-bold text-slate-900 leading-tight">{listing.title}</h3>
              <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" /> {listing.location}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-lg font-extrabold text-slate-900">Ksh {Number(listing.rent_amount).toLocaleString()}</div>
              <div className="text-[10px] text-slate-400">/month</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {listing.is_furnished && (
              <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide">
                Furnished
              </span>
            )}
            {listing.deposit_amount != null && (
              <span className="bg-slate-50 text-slate-600 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide">
                Deposit Ksh {Number(listing.deposit_amount).toLocaleString()}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {listing.bedrooms != null && (
              <div className="bg-slate-50 rounded-xl p-3 text-center">
                <BedDouble className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                <div className="text-sm font-bold text-slate-900">{listing.bedrooms}</div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wide">Bedrooms</div>
              </div>
            )}
            {listing.bathrooms != null && (
              <div className="bg-slate-50 rounded-xl p-3 text-center">
                <Bath className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                <div className="text-sm font-bold text-slate-900">{listing.bathrooms}</div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wide">Bathrooms</div>
              </div>
            )}
            {listing.square_feet != null && (
              <div className="bg-slate-50 rounded-xl p-3 text-center">
                <Ruler className="w-4 h-4 text-slate-400 mx-auto mb-1" />
                <div className="text-sm font-bold text-slate-900">{listing.square_feet}</div>
                <div className="text-[9px] text-slate-400 uppercase tracking-wide">Sq. Ft.</div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description</label>
            <p className="text-xs text-slate-600 leading-relaxed">{listing.description}</p>
          </div>

          {listing.latitude != null && listing.longitude != null && (
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Location</label>
              <ListingLocationMap latitude={listing.latitude} longitude={listing.longitude} label={listing.title} />
            </div>
          )}

          {listing.transit_notes && (
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Transit &amp; Commute</label>
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <Bus className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {listing.transit_notes}
              </p>
            </div>
          )}

          {listing.amenities?.length > 0 && (
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Amenities</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {listing.amenities.map((amenity) => (
                  <span key={amenity} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {amenity}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => onContact?.(listing)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-3 rounded-xl transition-all shadow-md"
          >
            Contact Agent
          </button>
        </div>
      </div>
    </div>
  );
}

export default ListingDetailsModal;

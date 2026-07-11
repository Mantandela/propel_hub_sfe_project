import { MapPin, Heart } from 'lucide-react';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&auto=format&fit=crop&q=80';

function ListingCard({ listing, onContact, onViewDetails, isFavorited, onToggleFavorite }) {
  const cardImage = listing.images?.length > 0 ? listing.images[0] : FALLBACK_IMAGE;

  return (
    <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
      <div>
        <div className="h-44 w-full bg-slate-100 relative">
          <img src={cardImage} alt={listing.title} className="w-full h-full object-cover" />
          <span className="absolute top-3 left-3 bg-white/90 text-slate-800 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs uppercase tracking-wide">
            {listing.status || 'Active'}
          </span>
          {onToggleFavorite && (
            <button
              onClick={() => onToggleFavorite(listing.listing_id)}
              title={isFavorited ? 'Remove from favorites' : 'Save to favorites'}
              className={`absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                isFavorited ? 'bg-red-500 text-white' : 'bg-white/90 text-slate-400 hover:text-red-500'
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={isFavorited ? 'currentColor' : 'none'} />
            </button>
          )}
          {listing.is_furnished && (
            <span className="absolute bottom-3 right-3 bg-blue-600 text-white text-[8px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Furnished
            </span>
          )}
          <div className="absolute bottom-3 left-3 bg-slate-900/80 text-white font-extrabold text-xs px-2 py-1 rounded-lg backdrop-blur-xs">
            Ksh {Number(listing.rent_amount).toLocaleString()}
            <span className="text-[10px] font-normal text-slate-300">/mo</span>
          </div>
        </div>

        <div className="p-4 space-y-2">
          <span className="text-[9px] font-bold text-blue-600 uppercase tracking-wide block">{listing.property_type}</span>
          <h4 className="text-sm font-bold text-slate-900 leading-tight truncate">{listing.title}</h4>
          <p className="text-[11px] text-slate-400 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-400 shrink-0" /> {listing.location}
          </p>
          <p className="text-[11px] text-slate-500 line-clamp-3 pt-1">{listing.description}</p>
        </div>
      </div>

      <div className="p-4 pt-0">
        <div className="flex items-center gap-2 justify-between border-t border-slate-50 pt-3 mt-2">
          <button onClick={() => onViewDetails?.(listing)} className="text-[11px] font-bold text-slate-400 hover:text-slate-700 underline">
            View Details
          </button>
          <button onClick={() => onContact?.(listing)} className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-3 py-2 rounded-lg transition-all">
            Contact Agent
          </button>
        </div>
      </div>
    </div>
  );
}

export default ListingCard;
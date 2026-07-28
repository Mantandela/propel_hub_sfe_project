import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import '../utils/leafletIconFix';

/**
 * Read-only pin display for a single listing's exact location, used in the
 * tenant-facing details modal. Renders nothing if the listing has no pin
 * (older listings uploaded before the map picker existed).
 */
function ListingLocationMap({ latitude, longitude, label }) {
  if (latitude == null || longitude == null) return null;

  const position = [latitude, longitude];

  return (
    <div className="rounded-lg overflow-hidden border border-slate-200">
      <MapContainer center={position} zoom={15} scrollWheelZoom={false} style={{ height: '180px', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={position}>{label && <Popup>{label}</Popup>}</Marker>
      </MapContainer>
    </div>
  );
}

export default ListingLocationMap;

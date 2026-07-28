import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import '../utils/leafletIconFix';

const NAIROBI_CENTER = [-1.286389, 36.817223];

function ClickToPlacePin({ onChange }) {
  useMapEvents({
    click(e) {
      onChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

/**
 * Lets a landlord drop a precise pin for a listing during upload. The map
 * always defaults to Nairobi since every neighborhood this app lists is
 * there; clicking anywhere places (or moves) the single marker.
 */
function LocationPickerMap({ latitude, longitude, onChange }) {
  const hasPin = latitude != null && longitude != null;
  const center = hasPin ? [latitude, longitude] : NAIROBI_CENTER;

  return (
    <div className="rounded-lg overflow-hidden border border-slate-200">
      <MapContainer center={center} zoom={hasPin ? 15 : 12} scrollWheelZoom={false} style={{ height: '220px', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickToPlacePin onChange={onChange} />
        {hasPin && <Marker position={[latitude, longitude]} />}
      </MapContainer>
    </div>
  );
}

export default LocationPickerMap;

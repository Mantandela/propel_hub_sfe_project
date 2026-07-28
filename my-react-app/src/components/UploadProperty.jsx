import { useState } from 'react';
import { Plus, ImagePlus, X, Loader2 } from 'lucide-react';
import { supabase } from '../utils/supabaseClient';
import { uploadImagesToCloudinary } from '../utils/cloudinaryUpload';
import LocationPickerMap from './LocationPickerMap';
import { PROPERTY_TYPES } from '../constants/propertyTypes';

const MAX_IMAGES = 5;
const NEIGHBORHOODS = ['Kilimani', 'Westlands', 'Kileleshwa', 'Roysambu', 'Lavington', 'Ngong Road'];
const AMENITIES = [
  'High-speed Wi-Fi',
  'In-unit Laundry',
  'Rooftop Gym',
  'Borehole Water',
  'Swimming Pool',
  'Parking Garage',
  'Balcony',
  'Backup Generator',
  '24/7 Security',
  'Private Garden',
  'Pet Friendly',
];

const EMPTY_FORM = {
  title: '',
  propertyType: PROPERTY_TYPES[0],
  neighborhood: NEIGHBORHOODS[0],
  rentAmount: '',
  depositAmount: '',
  bedrooms: '',
  bathrooms: '',
  squareFeet: '',
  address: '',
  latitude: null,
  longitude: null,
  transitNotes: '',
  amenities: [],
  description: '',
  isFurnished: false,
};

/**
 * Upload a new rental listing. Photos are pushed to Cloudinary (unsigned
 * upload preset) so we're not eating into Supabase storage, then their
 * secure URLs are stored on listings.images.
 */
function UploadProperty({ ownerId, onUploadSuccess }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFiles, setImageFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFilesSelected = (e) => {
    const files = Array.from(e.target.files || []);
    setImageFiles((prev) => {
      const remainingSlots = MAX_IMAGES - prev.length;
      if (remainingSlots <= 0) return prev;
      if (files.length > remainingSlots) {
        setErrorMsg(`You can upload up to ${MAX_IMAGES} photos per listing.`);
      }
      return [...prev, ...files.slice(0, remainingSlots)];
    });
    e.target.value = '';
  };

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const removeImage = (index) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePinChange = (lat, lng) => {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.title.trim() || !form.rentAmount || !form.address.trim() || !form.description.trim()) {
      setErrorMsg('Please fill in at least the title, monthly rent, street address, and description.');
      return;
    }

    if (form.latitude == null || form.longitude == null) {
      setErrorMsg('Please click on the map to drop a pin at the exact location.');
      return;
    }

    if (imageFiles.length > MAX_IMAGES) {
      setErrorMsg(`You can upload up to ${MAX_IMAGES} photos per listing.`);
      return;
    }

    setSubmitting(true);
    try {
      let imageUrls = [];
      if (imageFiles.length > 0) {
        imageUrls = await uploadImagesToCloudinary(imageFiles);
      }

      const { error } = await supabase.from('listings').insert([
        {
          owner_id: ownerId,
          title: form.title.trim(),
          description: form.description.trim(),
          rent_amount: Number(form.rentAmount),
          deposit_amount: form.depositAmount ? Number(form.depositAmount) : null,
          location: `${form.address.trim()}, ${form.neighborhood}, Nairobi`,
          latitude: form.latitude,
          longitude: form.longitude,
          property_type: form.propertyType,
          bedrooms: form.bedrooms ? Number(form.bedrooms) : null,
          bathrooms: form.bathrooms ? Number(form.bathrooms) : null,
          square_feet: form.squareFeet ? Number(form.squareFeet) : null,
          transit_notes: form.transitNotes.trim() || null,
          amenities: form.amenities,
          is_furnished: form.isFurnished,
          status: 'available',
          images: imageUrls,
        },
      ]);

      if (error) throw error;

      setForm(EMPTY_FORM);
      setImageFiles([]);
      onUploadSuccess?.();
    } catch (err) {
      console.error('Failed to upload property:', err.message);
      setErrorMsg(err.message || 'Something went wrong while uploading this property.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
      <div className="bg-linear-to-br from-emerald-600 to-slate-900 p-6 text-white relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/5" />
        <div className="absolute -right-2 top-10 w-16 h-16 rounded-full bg-white/5" />
        <span className="relative bg-white/10 border border-white/20 text-emerald-300 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase inline-block mb-3">
          New Listing
        </span>
        <h3 className="relative text-base font-bold flex items-center gap-2">
          <Plus className="w-4 h-4" /> Upload a New Rental Property
        </h3>
        <p className="relative text-xs text-emerald-100/80 mt-1.5 max-w-xl leading-relaxed">
          List your house in Kilimani, Westlands, Kileleshwa, Roysambu, Lavington, or Ngong Road. Once uploaded, the property will
          require system administrator review before going live to tenants.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {errorMsg && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs font-medium">{errorMsg}</div>}

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Property Display Title *</label>
          <input
            type="text"
            required
            placeholder="e.g. Kilimani Executive Chania Road Duplex"
            value={form.title}
            onChange={handleChange('title')}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Property Type *</label>
            <select
              value={form.propertyType}
              onChange={handleChange('propertyType')}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {PROPERTY_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Nairobi Neighborhood *</label>
            <select
              value={form.neighborhood}
              onChange={handleChange('neighborhood')}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {NEIGHBORHOODS.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Monthly Rent (Ksh) *</label>
            <input
              type="number"
              required
              min="0"
              placeholder="55000"
              value={form.rentAmount}
              onChange={handleChange('rentAmount')}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Refundable Deposit (Ksh)</label>
            <input
              type="number"
              min="0"
              placeholder="55000"
              value={form.depositAmount}
              onChange={handleChange('depositAmount')}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Bedrooms *</label>
            <input
              type="number"
              required
              min="0"
              placeholder="2"
              value={form.bedrooms}
              onChange={handleChange('bedrooms')}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Bathrooms *</label>
            <input
              type="number"
              required
              min="0"
              step="0.5"
              placeholder="2"
              value={form.bathrooms}
              onChange={handleChange('bathrooms')}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Square Feet *</label>
            <input
              type="number"
              required
              min="0"
              placeholder="850"
              value={form.squareFeet}
              onChange={handleChange('squareFeet')}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Full Street Address *</label>
          <input
            type="text"
            required
            placeholder="e.g. Chania Avenue off Woodley, Kilimani, Nairobi"
            value={form.address}
            onChange={handleChange('address')}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Pin Exact Location on Map *</label>
          <LocationPickerMap latitude={form.latitude} longitude={form.longitude} onChange={handlePinChange} />
          <p className="text-[10px] text-slate-400 mt-1.5">
            {form.latitude != null
              ? `Pin set at ${form.latitude.toFixed(5)}, ${form.longitude.toFixed(5)}. Click elsewhere to move it.`
              : 'Click anywhere on the map to drop a pin at this property.'}
          </p>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Estimated Transit / Commute Details</label>
          <input
            type="text"
            placeholder="e.g. 10 mins to major commercial centers"
            value={form.transitNotes}
            onChange={handleChange('transitNotes')}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Included Amenities Checklist</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {AMENITIES.map((amenity) => {
              const checked = form.amenities.includes(amenity);
              return (
                <label
                  key={amenity}
                  className={`flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                    checked ? 'bg-blue-50 border-blue-200 text-blue-700 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {amenity}
                  <input type="checkbox" checked={checked} onChange={() => toggleAmenity(amenity)} className="accent-blue-600" />
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Detailed Description *</label>
          <textarea
            rows={3}
            required
            placeholder="Provide a detailed description outlining access roads, utility metering, security, backup generator, water reserves, and neighborhood benefits..."
            value={form.description}
            onChange={handleChange('description')}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer w-fit">
          <input type="checkbox" checked={form.isFurnished} onChange={handleChange('isFurnished')} />
          This unit is furnished
        </label>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
            Property Photos ({imageFiles.length}/{MAX_IMAGES})
          </label>
          <div className="flex flex-wrap gap-3">
            {imageFiles.map((file, index) => (
              <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 group">
                <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute top-0.5 right-0.5 bg-slate-900/70 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {imageFiles.length < MAX_IMAGES && (
              <label className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-1 text-slate-400 cursor-pointer hover:border-blue-400 hover:text-blue-500 transition-colors">
                <ImagePlus className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Add photo</span>
                <input type="file" accept="image/*" multiple onChange={handleFilesSelected} className="hidden" />
              </label>
            )}
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">
            Up to {MAX_IMAGES} photos.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
        >
          {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {submitting ? 'Uploading Property...' : 'Upload Listing & Submit for Approval'}
        </button>
      </form>
    </div>
  );
}

export default UploadProperty;

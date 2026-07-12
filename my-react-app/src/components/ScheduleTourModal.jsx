import { useState } from 'react';
import { X, Video, MapPinned, Loader2, Check } from 'lucide-react';
import { supabase } from '../utils/supabaseClient';

/**
 * Lets a tenant request a virtual or in-person tour for the listing tied to
 * the currently open conversation. Also drops a companion message into that
 * conversation so the landlord sees the request without checking a separate
 * tab.
 */
function ScheduleTourModal({ open, onClose, tenantId, landlordId, listingId, listingTitle, onScheduled }) {
  const [tourType, setTourType] = useState('virtual');
  const [scheduledAt, setScheduledAt] = useState('');
  const [timeConfirmed, setTimeConfirmed] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;

  const handleDateTimeChange = (e) => {
    setScheduledAt(e.target.value);
    // Re-editing the time after confirming it should require re-confirming --
    // otherwise a stale "confirmed" state could stay visible for a time that
    // was since changed.
    setTimeConfirmed(false);
  };

  const handleConfirmTime = () => {
    if (!scheduledAt) {
      setErrorMsg('Please choose a date and time first.');
      return;
    }
    setErrorMsg('');
    setTimeConfirmed(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!scheduledAt) {
      setErrorMsg('Please choose a date and time for the tour.');
      return;
    }

    if (!timeConfirmed) {
      setErrorMsg('Please confirm your selected time with the OK button.');
      return;
    }

    setSubmitting(true);
    try {
      const isoScheduledAt = new Date(scheduledAt).toISOString();

      const { error: tourError } = await supabase.from('tours').insert([
        {
          listing_id: listingId,
          tenant_id: tenantId,
          landlord_id: landlordId,
          tour_type: tourType,
          scheduled_at: isoScheduledAt,
          notes: notes.trim() || null,
        },
      ]);

      if (tourError) throw tourError;

      await supabase.from('messages').insert([
        {
          sender_id: tenantId,
          receiver_id: landlordId,
          listing_id: listingId,
          message_text: `📅 Requested a ${tourType === 'virtual' ? 'virtual' : 'in-person'} tour for ${new Date(
            isoScheduledAt
          ).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.`,
          is_read: false,
        },
      ]);

      setScheduledAt('');
      setTimeConfirmed(false);
      setNotes('');
      setTourType('virtual');
      onScheduled?.();
      onClose();
    } catch (err) {
      console.error('Failed to schedule tour:', err.message);
      setErrorMsg(err.message || 'Something went wrong while scheduling this tour.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-200">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Schedule a Tour</h3>
            {listingTitle && <p className="text-xs text-slate-400 mt-0.5">{listingTitle}</p>}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs font-medium mb-4">{errorMsg}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Tour Type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTourType('virtual')}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 text-xs font-bold transition-all ${
                  tourType === 'virtual' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500'
                }`}
              >
                <Video className="w-3.5 h-3.5" /> Virtual
              </button>
              <button
                type="button"
                onClick={() => setTourType('in_person')}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 text-xs font-bold transition-all ${
                  tourType === 'in_person' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-500'
                }`}
              >
                <MapPinned className="w-3.5 h-3.5" /> In-Person
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Preferred Date &amp; Time</label>
            <div className="flex gap-2">
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={handleDateTimeChange}
                min={new Date().toISOString().slice(0, 16)}
                className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleConfirmTime}
                className={`shrink-0 px-3.5 rounded-lg text-xs font-bold transition-colors ${
                  timeConfirmed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                OK
              </button>
            </div>
            {timeConfirmed && scheduledAt && (
              <p className="text-[11px] text-emerald-600 mt-1.5 flex items-center gap-1">
                <Check className="w-3 h-3" /> Confirmed for{' '}
                {new Date(scheduledAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Note to Landlord (Optional)</label>
            <textarea
              rows={2}
              placeholder="Anything the landlord should know before the tour..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !timeConfirmed}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-bold py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {submitting ? 'Requesting...' : timeConfirmed ? 'Request Tour' : 'Confirm time to continue'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ScheduleTourModal;

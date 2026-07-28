import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import UploadProperty from './UploadProperty';
import { supabase } from '../utils/supabaseClient';
import { uploadImagesToCloudinary } from '../utils/cloudinaryUpload';

vi.mock('../utils/supabaseClient', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: vi.fn().mockResolvedValue({ error: null }),
    })),
  },
}));

vi.mock('../utils/cloudinaryUpload', () => ({
  uploadImagesToCloudinary: vi.fn().mockResolvedValue([]),
}));

// The real map picker needs real layout/geometry that jsdom doesn't provide.
// Stub it with a button that reports a fixed pin, so submit-flow tests can
// satisfy the "pin required" validation without driving an actual Leaflet map.
vi.mock('./LocationPickerMap', () => ({
  default: ({ onChange }) => (
    <button type="button" onClick={() => onChange(-1.28333, 36.81667)}>
      Set Test Pin
    </button>
  ),
}));

function makeImageFile(name) {
  return new File(['x'], name, { type: 'image/jpeg' });
}

function getFileInput() {
  return document.querySelector('input[type="file"]');
}

describe('UploadProperty image limit', () => {
  it('caps staged photos at 5 and shows an error when more are selected at once', () => {
    render(<UploadProperty ownerId="owner-1" />);

    const files = Array.from({ length: 6 }, (_, i) => makeImageFile(`photo-${i}.jpg`));
    fireEvent.change(getFileInput(), { target: { files } });

    expect(screen.getByText('Property Photos (5/5)')).toBeInTheDocument();
    expect(screen.getByText('You can upload up to 5 photos per listing.')).toBeInTheDocument();
  });

  it('hides the add-photo control once 5 photos are staged', () => {
    render(<UploadProperty ownerId="owner-1" />);

    const files = Array.from({ length: 5 }, (_, i) => makeImageFile(`photo-${i}.jpg`));
    fireEvent.change(getFileInput(), { target: { files } });

    expect(screen.getByText('Property Photos (5/5)')).toBeInTheDocument();
    expect(document.querySelector('input[type="file"]')).toBeNull();
  });

  it('ignores further selections once the cap is already reached', () => {
    render(<UploadProperty ownerId="owner-1" />);

    fireEvent.change(getFileInput(), {
      target: { files: Array.from({ length: 5 }, (_, i) => makeImageFile(`photo-${i}.jpg`)) },
    });
    expect(screen.getByText('Property Photos (5/5)')).toBeInTheDocument();

    // Add-photo control is gone, so there's nothing left to select more files with.
    expect(getFileInput()).toBeNull();
  });

  it('never sends more than 5 files to Cloudinary on submit', async () => {
    render(<UploadProperty ownerId="owner-1" />);

    fireEvent.change(getFileInput(), {
      target: { files: Array.from({ length: 5 }, (_, i) => makeImageFile(`photo-${i}.jpg`)) },
    });

    fireEvent.change(screen.getByPlaceholderText(/Kilimani Executive/), { target: { value: 'Nice place' } });
    fireEvent.change(screen.getAllByPlaceholderText('55000')[0], { target: { value: '50000' } });
    fireEvent.change(screen.getByPlaceholderText(/Chania Avenue/), { target: { value: '123 Test St' } });
    fireEvent.change(screen.getByPlaceholderText(/Provide a detailed description/), {
      target: { value: 'A lovely apartment with plenty of space.' },
    });
    const [bedrooms, bathrooms] = screen.getAllByPlaceholderText('2');
    fireEvent.change(bedrooms, { target: { value: '2' } });
    fireEvent.change(bathrooms, { target: { value: '2' } });
    fireEvent.change(screen.getByPlaceholderText('850'), { target: { value: '850' } });
    fireEvent.click(screen.getByRole('button', { name: 'Set Test Pin' }));

    fireEvent.click(screen.getByRole('button', { name: /Upload Listing/ }));

    await vi.waitFor(() => {
      expect(uploadImagesToCloudinary).toHaveBeenCalledTimes(1);
    });
    expect(uploadImagesToCloudinary.mock.calls[0][0]).toHaveLength(5);
    expect(supabase.from).toHaveBeenCalledWith('listings');
  });
});

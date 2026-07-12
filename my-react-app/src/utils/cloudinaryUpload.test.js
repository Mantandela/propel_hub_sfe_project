import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { uploadImageToCloudinary, uploadImagesToCloudinary } from './cloudinaryUpload';

describe('cloudinaryUpload', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves with the secure_url on a successful upload', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ secure_url: 'https://res.cloudinary.com/demo/image/upload/photo.jpg' }),
    });

    const url = await uploadImageToCloudinary(new File(['x'], 'photo.jpg'));

    expect(url).toBe('https://res.cloudinary.com/demo/image/upload/photo.jpg');
  });

  it("throws with Cloudinary's own error message when the upload fails", async () => {
    globalThis.fetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: { message: 'Upload preset not found' } }),
    });

    await expect(uploadImageToCloudinary(new File(['x'], 'photo.jpg'))).rejects.toThrow('Upload preset not found');
  });

  it('falls back to a generic error message when Cloudinary does not provide one', async () => {
    globalThis.fetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({}),
    });

    await expect(uploadImageToCloudinary(new File(['x'], 'photo.jpg'))).rejects.toThrow('Image upload to Cloudinary failed.');
  });

  it('uploads multiple files in parallel and preserves their order in the result', async () => {
    globalThis.fetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ secure_url: 'https://cdn.test/a.jpg' }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ secure_url: 'https://cdn.test/b.jpg' }) });

    const urls = await uploadImagesToCloudinary([new File(['a'], 'a.jpg'), new File(['b'], 'b.jpg')]);

    expect(urls).toEqual(['https://cdn.test/a.jpg', 'https://cdn.test/b.jpg']);
  });

  it('rejects the whole batch if any single file fails to upload', async () => {
    globalThis.fetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ secure_url: 'https://cdn.test/a.jpg' }) })
      .mockResolvedValueOnce({ ok: false, json: () => Promise.resolve({ error: { message: 'File too large' } }) });

    await expect(uploadImagesToCloudinary([new File(['a'], 'a.jpg'), new File(['b'], 'b.jpg')])).rejects.toThrow('File too large');
  });
});

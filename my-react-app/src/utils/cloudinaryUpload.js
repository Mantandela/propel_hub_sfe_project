// Uploads listing photos straight from the browser to Cloudinary using an
// unsigned upload preset, so the (currently auth-only) backend never has to
// touch image bytes and Supabase storage quota isn't used for this.
//
// Requires an unsigned upload preset configured in the Cloudinary dashboard
// (Settings -> Upload -> Upload presets -> Add upload preset -> Signing mode:
// Unsigned) and these two vars in my-react-app/.env:
//   VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
//   VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-preset-name

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

if (!CLOUD_NAME || !UPLOAD_PRESET) {
  console.error(
    'Missing Cloudinary environment variables. Check that VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET are set in your .env file.'
  );
}

/**
 * Uploads a single image file to Cloudinary and resolves with its secure URL.
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function uploadImageToCloudinary(file) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error?.message || 'Image upload to Cloudinary failed.');
  }

  return result.secure_url;
}

/**
 * Uploads multiple image files in parallel and resolves with their secure URLs
 * in the same order as the input files.
 * @param {File[]} files
 * @returns {Promise<string[]>}
 */
export async function uploadImagesToCloudinary(files) {
  return Promise.all(files.map(uploadImageToCloudinary));
}

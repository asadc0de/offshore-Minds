import axios from 'axios';

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];
export const ALLOWED_GIF_MIME_TYPES = ['image/gif'];
export const ALLOWED_MEDIA_MIME_TYPES = [
  ...ALLOWED_IMAGE_MIME_TYPES,
  ...ALLOWED_GIF_MIME_TYPES,
];

/**
 * Validate image or GIF file before uploading to Cloudinary.
 * Rejects videos and unsupported formats.
 */
export const validateMediaFile = (file) => {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();

  const isGif = mime === 'image/gif' || name.endsWith('.gif');
  const isAllowedImage =
    ALLOWED_IMAGE_MIME_TYPES.includes(mime) ||
    /\.(jpe?g|png|webp)$/i.test(name);

  if (!isGif && !isAllowedImage) {
    return {
      valid: false,
      error: 'Unsupported format. Please upload JPG, JPEG, PNG, WebP, or animated GIF files only.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 10 MB limit.`,
    };
  }

  return {
    valid: true,
    mediaType: isGif ? 'gif' : 'image',
  };
};

/**
 * Legacy helper preserved for backwards compatibility across existing editors.
 */
export const uploadToCloudinary = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);
  formData.append('cloud_name', import.meta.env.VITE_CLOUDINARY_CLOUD_NAME);

  try {
    const response = await axios.post(
      `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
      formData
    );
    return response.data.secure_url;
  } catch (error) {
    console.error("Error uploading to Cloudinary:", error);
    throw error;
  }
};

/**
 * Upload an image or animated GIF to Cloudinary and return full metadata
 * for the Media Library and Firestore persistence.
 */
export const uploadMediaToCloudinary = async (file, onProgress) => {
  const validation = validateMediaFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error('Cloudinary configuration is missing in environment variables.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('cloud_name', cloudName);

  const response = await axios.post(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    formData,
    {
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    }
  );

  const data = response.data;
  const isGif = validation.mediaType === 'gif' || data.format?.toLowerCase() === 'gif';

  return {
    publicId: data.public_id,
    secureUrl: data.secure_url,
    fileName: file.name || data.original_filename || 'untitled',
    mediaType: isGif ? 'gif' : 'image',
    format: data.format || (isGif ? 'gif' : 'jpg'),
    fileSize: data.bytes || file.size || 0,
    width: data.width || null,
    height: data.height || null,
  };
};

/**
 * Generate an optimized Cloudinary delivery URL for static images.
 * For GIFs, returns the original URL untouched so animation is strictly preserved.
 */
export const getOptimizedImageUrl = (url, { width, mediaType } = {}) => {
  if (!url || typeof url !== 'string') return '';

  // Never transform GIFs with f_auto so animation is preserved
  if (mediaType === 'gif' || /\.gif(\?|$)/i.test(url)) {
    return url;
  }

  // Only transform Cloudinary upload URLs that don't already have f_auto
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }

  if (url.includes('/image/upload/f_auto')) {
    return url;
  }

  const transforms = ['f_auto', 'q_auto'];
  if (width && Number.isFinite(width)) {
    transforms.push(`w_${width}`, 'c_limit');
  }

  return url.replace('/image/upload/', `/image/upload/${transforms.join(',')}/`);
};

export interface AvatarUploadResult {
  url: string;
  source: 'cloudinary' | 'local';
}

const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() ?? '';
const UPLOAD_PRESET = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() ?? '';
const FOLDER = (import.meta.env.VITE_CLOUDINARY_FOLDER as string | undefined)?.trim() || 'lifeline/avatars';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export function isCloudinaryConfigured(): boolean {
  return Boolean(CLOUD_NAME && UPLOAD_PRESET);
}

/**
 * Inserts a safe square face-crop + auto-format optimization transform into a Cloudinary delivery URL.
 */
function optimizeCloudinaryUrl(secureUrl: string): string {
  return secureUrl.replace(
    '/image/upload/',
    '/image/upload/w_400,h_400,c_fill,g_face,q_auto,f_auto/',
  );
}

/**
 * Resizes an image client-side into a compact square data URL so profile photos
 * work immediately even before Cloudinary env vars are configured.
 */
function compressToDataUrl(file: File, size = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadProfileAvatar(file: File): Promise<AvatarUploadResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please choose a PNG, JPG, WebP, or GIF image.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  if (isCloudinaryConfigured()) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    if (FOLDER) formData.append('folder', FOLDER);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      throw new Error(body.error?.message || `Cloudinary upload failed (${res.status}).`);
    }
    const data = (await res.json()) as { secure_url?: string };
    if (!data.secure_url) {
      throw new Error('Cloudinary did not return an image URL.');
    }
    return {
      url: optimizeCloudinaryUrl(data.secure_url),
      source: 'cloudinary',
    };
  }

  const dataUrl = await compressToDataUrl(file);
  return { url: dataUrl, source: 'local' };
}

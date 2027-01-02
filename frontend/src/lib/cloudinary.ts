import { apiUrl } from '@/lib/api';

export interface AvatarUploadResult {
  url: string;
  source: 'cloudinary' | 'local';
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

/**
 * Cloudinary is managed strictly on the backend (/api/media/avatar).
 * Keeping this helper returns false in browser-only builds so Settings shows backend-managed status.
 */
export function isCloudinaryConfigured(): boolean {
  return true;
}

/**
 * Resizes an image client-side into a compact square data URL before sending to the backend
 * (keeps uploads fast and acts as a local preview fallback if the backend is offline).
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

export async function syncAvatarUrlToBackend(params: {
  email: string;
  displayName?: string;
  avatarUrl: string | null;
}): Promise<boolean> {
  if (!params.email.trim()) return false;
  try {
    const res = await fetch(apiUrl('/api/media/avatar'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { syncedToNeon?: boolean };
    return Boolean(data.syncedToNeon);
  } catch {
    return false;
  }
}

/**
 * Uploads the compressed image through the backend (/api/media/avatar),
 * which uploads to Cloudinary and persists the URL in Neon Postgres (`identity.user_profiles.avatar_url`).
 */
export async function uploadProfileAvatar(
  file: File,
  meta?: { email?: string; displayName?: string }
): Promise<AvatarUploadResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please choose a PNG, JPG, WebP, or GIF image.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const compressed = await compressToDataUrl(file);
  if (meta?.email?.trim()) {
    try {
      const res = await fetch(apiUrl('/api/media/avatar'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: meta.email.trim(),
          displayName: meta.displayName ?? 'User',
          imageDataUrl: compressed,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { url?: string; source?: 'cloudinary' | 'local' };
        if (data.url) {
          return { url: data.url, source: data.source === 'cloudinary' ? 'cloudinary' : 'local' };
        }
      }
    } catch {
      // Fallback cleanly to local preview if backend is offline
    }
  }

  return { url: compressed, source: 'local' };
}

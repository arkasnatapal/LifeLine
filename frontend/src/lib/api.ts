/**
 * Resolves backend API URLs cleanly across local dev (Vite proxy) and Render production.
 * Override anytime via VITE_API_URL in frontend environment variables.
 */
const ENV_API = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/$/, '');

const PROD_RENDER_API = 'https://lifeline-backend-eqee.onrender.com';

export const API_BASE_URL =
  ENV_API && !ENV_API.includes('localhost')
    ? ENV_API
    : typeof window !== 'undefined' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ? PROD_RENDER_API
      : '';

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

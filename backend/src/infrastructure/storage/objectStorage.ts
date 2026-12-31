import { env } from '../config/env.js';

export interface SignedUrlRequest {
  userId: string;
  objectKey: string;
  operation: 'get' | 'put';
  contentType?: string;
}

/**
 * Object storage adapter contract for Cloudflare R2 / S3-compatible storage.
 * Raw binaries (journal attachments, optional voice clips, exports) are NEVER
 * stored inside PostgreSQL.
 */
export function buildUserObjectKey(userId: string, category: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `users/${userId}/${category}/${Date.now()}-${safeName}`;
}

export function isObjectStorageConfigured(): boolean {
  return Boolean(env.OBJECT_STORAGE_BUCKET && process.env.OBJECT_STORAGE_ACCESS_KEY_ID);
}

export function getSignedUrlStatus(req: SignedUrlRequest) {
  if (!req.objectKey.startsWith(`users/${req.userId}/`)) {
    throw new Error('Forbidden: object key does not belong to requesting user.');
  }
  return {
    configured: isObjectStorageConfigured(),
    bucket: env.OBJECT_STORAGE_BUCKET ?? null,
    ttlSeconds: env.OBJECT_STORAGE_SIGNED_URL_TTL_SECONDS,
    objectKey: req.objectKey,
    operation: req.operation,
  };
}

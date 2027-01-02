import path from 'path';
import { z } from 'zod';
import dotenv from 'dotenv';

// Load backend/.env first, then root .env.local / .env populated by `neon deploy`.
// Existing process.env or backend/.env values take precedence.
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'testing', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  APP_URL: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  DATABASE_URL_UNPOOLED: z.string().optional(),
  DATABASE_POOL_URL: z.string().optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
  ENABLE_RLS_CONTEXT: z.coerce.boolean().default(true),
  REDIS_URL: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_UPLOAD_PRESET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().default('lifeline/avatars'),
  OBJECT_STORAGE_BUCKET: z.string().optional(),
  OBJECT_STORAGE_SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  JWT_SECRET: z.string().default('dev-only-change-in-production-lifeline-secret'),
  AI_PROVIDER: z.enum(['none', 'gemini', 'openai', 'anthropic']).default('none'),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('gemini-2.5-flash'),
  AI_EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(1536),
  ALLOW_DEMO_MODE: z.coerce.boolean().default(true),
});

export type EnvConfig = z.infer<typeof EnvSchema>;
export const env: EnvConfig = EnvSchema.parse(process.env);

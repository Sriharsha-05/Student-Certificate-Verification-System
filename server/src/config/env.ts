import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const booleanFromEnv = z.union([z.boolean(), z.string()]).transform((val) => {
  if (typeof val === 'boolean') return val;
  return val.toLowerCase() === 'true' || val === '1';
});

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    CLIENT_URL: z.string().url().default('http://localhost:5173'),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),
    MONGODB_URI: z.string().default(''),
    USE_IN_MEMORY_DB: booleanFromEnv.default(false),
    SEED_DEMO_DATA: booleanFromEnv.default(false),
    JWT_SECRET: z.string().default('dev-only-insecure-jwt-secret-change-in-production-32chars'),
    JWT_EXPIRES_IN: z.string().default('7d'),
    BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
    ETHEREUM_RPC_URL: z.string().default('http://127.0.0.1:8545'),
    CONTRACT_ADDRESS: z.string().default(''),
    CHAIN_ID: z.coerce.number().int().default(31337),
    ISSUER_PRIVATE_KEY: z.string().default(''),
    ENABLE_RELAYED_SIGNING: booleanFromEnv.default(false),
    IPFS_MODE: z.enum(['pinata', 'local']).default('pinata'),
    PINATA_JWT: z.string().default(''),
    PINATA_API_KEY: z.string().default(''),
    PINATA_SECRET_API_KEY: z.string().default(''),
    PINATA_GATEWAY_URL: z.string().url().default('https://gateway.pinata.cloud'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (!data.MONGODB_URI || data.USE_IN_MEMORY_DB) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production requires a real MONGODB_URI and USE_IN_MEMORY_DB=false',
          path: ['MONGODB_URI'],
        });
      }
      if (data.JWT_SECRET.length < 32 || data.JWT_SECRET.includes('dev-only')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production requires a strong JWT_SECRET (>= 32 chars)',
          path: ['JWT_SECRET'],
        });
      }
      if (
        data.IPFS_MODE === 'pinata' &&
        !data.PINATA_JWT &&
        (!data.PINATA_API_KEY || !data.PINATA_SECRET_API_KEY)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Production Pinata IPFS mode requires PINATA_JWT or API key/secret',
          path: ['PINATA_JWT'],
        });
      }
    }
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Environment validation failed');
}

export const env = parsed.data;

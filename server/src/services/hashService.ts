import crypto from 'crypto';
import { ApiError } from '../utils/ApiError';

const BYTES32_HEX_REGEX = /^0x[0-9a-fA-F]{64}$/;

export function computeSha256Hex(buffer: Buffer): string {
  const digest = crypto.createHash('sha256').update(buffer).digest('hex');
  return `0x${digest.toLowerCase()}`;
}

export function normalizeBytes32Hash(hash: string): string {
  const trimmed = hash.trim();
  const prefixed = trimmed.startsWith('0x') ? trimmed : `0x${trimmed}`;
  if (!BYTES32_HEX_REGEX.test(prefixed)) {
    throw new ApiError(400, 'Invalid SHA-256 bytes32 hash format', 'INVALID_HASH_FORMAT');
  }
  return prefixed.toLowerCase();
}

export function hashIpAddress(ip: string): string {
  return crypto
    .createHash('sha256')
    .update(`scvs-ip-salt:${ip || 'unknown'}`)
    .digest('hex');
}

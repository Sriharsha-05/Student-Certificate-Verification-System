import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const CID_REGEX = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-z2-7]{50,})$/;
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const LOCAL_IPFS_DIR = path.resolve(__dirname, '../../.local-ipfs');

function encodeBase58(buffer: Buffer): string {
  let num = BigInt('0x' + buffer.toString('hex'));
  let encoded = '';
  while (num > 0n) {
    const remainder = Number(num % 58n);
    encoded = BASE58_ALPHABET[remainder] + encoded;
    num = num / 58n;
  }
  for (let i = 0; i < buffer.length && buffer[i] === 0; i++) {
    encoded = '1' + encoded;
  }
  return encoded;
}

/**
 * Generates a deterministic valid CIDv0 string (multihash 0x12 0x20 + SHA-256 digest)
 * for offline local development mode when IPFS_MODE=local.
 */
function computeDeterministicCidV0(buffer: Buffer): string {
  const sha256Digest = crypto.createHash('sha256').update(buffer).digest();
  const multihash = Buffer.concat([Buffer.from([0x12, 0x20]), sha256Digest]);
  return encodeBase58(multihash);
}

export interface IpfsUploadResult {
  cid: string;
  size: number;
  gatewayUrl: string;
  provider: 'pinata' | 'local';
}

function getPinataAuthHeaders(): Record<string, string> {
  if (env.PINATA_JWT) {
    return { Authorization: `Bearer ${env.PINATA_JWT}` };
  }
  if (env.PINATA_API_KEY && env.PINATA_SECRET_API_KEY) {
    return {
      pinata_api_key: env.PINATA_API_KEY,
      pinata_secret_api_key: env.PINATA_SECRET_API_KEY,
    };
  }
  throw new ApiError(
    503,
    'Pinata IPFS credentials are missing. Configure PINATA_JWT or API keys, or set IPFS_MODE=local for offline dev.',
    'IPFS_NOT_CONFIGURED',
  );
}

export function getGatewayUrl(cid: string): string {
  const base = env.PINATA_GATEWAY_URL.replace(/\/$/, '');
  return `${base}/ipfs/${cid}`;
}

export async function uploadPdfToIpfs(
  pdfBuffer: Buffer,
  fileName: string,
  metadata: Record<string, string> = {},
): Promise<IpfsUploadResult> {
  if (!pdfBuffer || pdfBuffer.length === 0) {
    throw new ApiError(400, 'Cannot upload an empty PDF buffer to IPFS', 'INVALID_PDF');
  }

  if (env.IPFS_MODE === 'local') {
    if (env.NODE_ENV === 'production') {
      throw new ApiError(
        500,
        'Local IPFS storage is not allowed in production',
        'IPFS_CONFIG_ERROR',
      );
    }
    fs.mkdirSync(LOCAL_IPFS_DIR, { recursive: true });
    const cid = computeDeterministicCidV0(pdfBuffer);
    fs.writeFileSync(path.join(LOCAL_IPFS_DIR, `${cid}.pdf`), pdfBuffer);
    return {
      cid,
      size: pdfBuffer.length,
      gatewayUrl: getGatewayUrl(cid),
      provider: 'local',
    };
  }

  const headers = getPinataAuthHeaders();
  const formData = new FormData();
  const blob = new Blob([new Uint8Array(pdfBuffer)], { type: 'application/pdf' });
  formData.append('file', blob, fileName);
  formData.append(
    'pinataMetadata',
    JSON.stringify({
      name: fileName,
      keyvalues: metadata,
    }),
  );
  formData.append(
    'pinataOptions',
    JSON.stringify({
      cidVersion: 0,
    }),
  );

  let response: Response;
  try {
    response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers,
      body: formData,
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    throw new ApiError(
      502,
      `Failed to connect to Pinata IPFS service: ${error instanceof Error ? error.message : 'Network error'}`,
      'IPFS_NETWORK_ERROR',
    );
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new ApiError(
      502,
      `Pinata IPFS upload rejected (${response.status}): ${errText || response.statusText}`,
      'IPFS_UPLOAD_FAILED',
    );
  }

  const payload = (await response.json()) as { IpfsHash?: string; PinSize?: number };
  if (!payload?.IpfsHash || !CID_REGEX.test(payload.IpfsHash)) {
    throw new ApiError(
      502,
      'Pinata returned an invalid or empty IPFS CID',
      'INVALID_IPFS_RESPONSE',
    );
  }

  return {
    cid: payload.IpfsHash,
    size: payload.PinSize ?? pdfBuffer.length,
    gatewayUrl: getGatewayUrl(payload.IpfsHash),
    provider: 'pinata',
  };
}

export async function retrievePdfFromIpfs(cid: string): Promise<Buffer> {
  if (!CID_REGEX.test(cid)) {
    throw new ApiError(400, 'Invalid IPFS CID format', 'INVALID_CID');
  }

  if (env.IPFS_MODE === 'local') {
    const filePath = path.join(LOCAL_IPFS_DIR, `${cid}.pdf`);
    if (!fs.existsSync(filePath)) {
      throw new ApiError(
        404,
        'Certificate document not found in local IPFS store',
        'IPFS_NOT_FOUND',
      );
    }
    return fs.readFileSync(filePath);
  }

  let response: Response;
  try {
    response = await fetch(getGatewayUrl(cid), {
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    throw new ApiError(
      502,
      `Failed to retrieve document from IPFS gateway: ${error instanceof Error ? error.message : 'Network error'}`,
      'IPFS_GATEWAY_ERROR',
    );
  }

  if (!response.ok) {
    throw new ApiError(
      response.status === 404 ? 404 : 502,
      `IPFS gateway returned ${response.status} for CID ${cid}`,
      'IPFS_FETCH_FAILED',
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new ApiError(
      502,
      'Retrieved IPFS payload is not a valid PDF document',
      'INVALID_IPFS_PDF',
    );
  }
  return buffer;
}

export async function unpinFromIpfs(cid: string): Promise<void> {
  if (!CID_REGEX.test(cid)) return;

  if (env.IPFS_MODE === 'local') {
    const filePath = path.join(LOCAL_IPFS_DIR, `${cid}.pdf`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return;
  }

  try {
    const headers = getPinataAuthHeaders();
    await fetch(`https://api.pinata.cloud/pinning/unpin/${cid}`, {
      method: 'DELETE',
      headers,
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    // Best-effort cleanup for aborted drafts
  }
}

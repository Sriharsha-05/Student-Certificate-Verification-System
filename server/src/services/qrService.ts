import QRCode from 'qrcode';
import { env } from '../config/env';

export function generateVerificationUrl(certificateId: string): string {
  const baseUrl = env.CLIENT_URL.replace(/\/$/, '');
  return `${baseUrl}/verify/${encodeURIComponent(certificateId)}`;
}

export async function generateQrPngBuffer(url: string): Promise<Buffer> {
  return QRCode.toBuffer(url, {
    type: 'png',
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0B1221',
      light: '#FFFFFF',
    },
  });
}

export async function generateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0B1221',
      light: '#FFFFFF',
    },
  });
}

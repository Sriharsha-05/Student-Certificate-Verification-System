import PDFDocument from 'pdfkit';
import zlib from 'zlib';

export interface CertificatePdfInput {
  certificateId: string;
  studentFullName: string;
  studentId: string;
  universityName: string;
  degreeCourse: string;
  department: string;
  graduationYear: number;
  certificateTitle: string;
  issueDate: Date;
  qrPngBuffer: Buffer;
}

const CERT_ID_REGEX = /SCVS-\d{4}-[A-Z0-9]{4,16}/;

/**
 * Generates an institutional-grade landscape A4 certificate PDF with embedded QR code.
 * The caller calculates SHA-256 over the returned Buffer before IPFS upload and on-chain anchoring.
 */
export async function generateCertificatePdf(input: CertificatePdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 40,
      info: {
        Title: input.certificateId,
        Subject: `Academic Credential - ${input.certificateId}`,
        Author: input.universityName,
        Creator: 'CertiChain Verification Engine',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageW = doc.page.width;
    const pageH = doc.page.height;

    // Subtle ivory parchment backdrop
    doc.rect(0, 0, pageW, pageH).fill('#F8FAFC');

    // Outer deep navy frame
    doc
      .lineWidth(6)
      .strokeColor('#0B1221')
      .rect(22, 22, pageW - 44, pageH - 44)
      .stroke();

    // Inner accent electric blue border
    doc
      .lineWidth(1.5)
      .strokeColor('#2563EB')
      .rect(34, 34, pageW - 68, pageH - 68)
      .stroke();

    // Top-right and bottom-left subtle geometric corner accents
    doc.save();
    doc.fillColor('#0B1221').rect(22, 22, 160, 8).fill();
    doc.fillColor('#06B6D4').rect(182, 22, 70, 8).fill();
    doc
      .fillColor('#0B1221')
      .rect(pageW - 182, pageH - 30, 160, 8)
      .fill();
    doc
      .fillColor('#06B6D4')
      .rect(pageW - 252, pageH - 30, 70, 8)
      .fill();
    doc.restore();

    // Institutional Seal Emblem (top center)
    const centerX = pageW / 2;
    doc.save();
    doc.circle(centerX, 82, 24).fill('#0B1221');
    doc.circle(centerX, 82, 19).lineWidth(1.5).strokeColor('#38BDF8').stroke();
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('CC', centerX - 18, 76, { width: 36, align: 'center' });
    doc.restore();

    // University / Institution Header
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(18)
      .text(input.universityName.toUpperCase(), 70, 118, {
        width: pageW - 140,
        align: 'center',
        characterSpacing: 1.5,
      });

    doc
      .fillColor('#2563EB')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('BLOCKCHAIN-VERIFIED ACADEMIC CREDENTIAL', 70, 144, {
        width: pageW - 140,
        align: 'center',
        characterSpacing: 2,
      });

    // Divider line
    doc
      .moveTo(centerX - 160, 166)
      .lineTo(centerX + 160, 166)
      .lineWidth(1)
      .strokeColor('#CBD5E1')
      .stroke();

    // Certificate Title
    doc
      .fillColor('#0B1221')
      .font('Helvetica-Bold')
      .fontSize(26)
      .text(input.certificateTitle, 70, 182, {
        width: pageW - 140,
        align: 'center',
      });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(12)
      .text('This credential is officially conferred upon', 70, 224, {
        width: pageW - 140,
        align: 'center',
      });

    // Student Full Name
    doc
      .fillColor('#0B1221')
      .font('Helvetica-Bold')
      .fontSize(30)
      .text(input.studentFullName, 70, 250, {
        width: pageW - 140,
        align: 'center',
      });

    // Student ID & Degree description
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(12)
      .text(`Student ID: ${input.studentId}   |   Department of ${input.department}`, 70, 294, {
        width: pageW - 140,
        align: 'center',
      });

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(16)
      .text(input.degreeCourse, 80, 326, {
        width: pageW - 160,
        align: 'center',
      });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(11.5)
      .text(
        `Having successfully satisfied all institutional academic requirements for the graduating class of ${input.graduationYear}.`,
        110,
        356,
        {
          width: pageW - 220,
          align: 'center',
        },
      );

    // Bottom Metadata & Verification Panel
    const formattedDate = input.issueDate.toISOString().split('T')[0];
    const bottomY = 428;

    // Left block: Issue Date & Registrar Signature
    doc
      .moveTo(80, bottomY + 34)
      .lineTo(270, bottomY + 34)
      .lineWidth(1)
      .strokeColor('#94A3B8')
      .stroke();

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`Issued: ${formattedDate}`, 80, bottomY + 12, { width: 190, align: 'center' });

    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(9)
      .text('OFFICE OF THE UNIVERSITY REGISTRAR', 80, bottomY + 42, {
        width: 190,
        align: 'center',
      });

    // Center block: Certificate ID & Cryptographic Proof Notice
    doc.roundedRect(centerX - 135, bottomY + 4, 270, 56, 6).fillAndStroke('#EFF6FF', '#BFDBFE');

    doc
      .fillColor('#1E40AF')
      .font('Helvetica-Bold')
      .fontSize(9)
      .text('UNIQUE CREDENTIAL IDENTIFIER', centerX - 125, bottomY + 13, {
        width: 250,
        align: 'center',
      });

    doc
      .fillColor('#0B1221')
      .font('Courier-Bold')
      .fontSize(12)
      .text(input.certificateId, centerX - 125, bottomY + 29, {
        width: 250,
        align: 'center',
      });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(8)
      .text('Anchored on Ethereum • Stored on IPFS', centerX - 125, bottomY + 46, {
        width: 250,
        align: 'center',
      });

    // Right block: QR Code Box
    const qrX = pageW - 175;
    const qrY = bottomY - 14;
    doc.roundedRect(qrX - 6, qrY - 6, 94, 108, 6).fillAndStroke('#FFFFFF', '#CBD5E1');
    doc.image(input.qrPngBuffer, qrX, qrY, { width: 82, height: 82 });
    doc
      .fillColor('#334155')
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .text('SCAN TO VERIFY', qrX - 4, qrY + 86, { width: 90, align: 'center' });

    doc.end();
  });
}

/**
 * Extracts a certificate ID from an uploaded PDF's Info dictionary or deflated streams
 * so tampered documents submitted without an explicit ID can still be checked against
 * their claimed on-chain record and flagged as TAMPERED.
 */
export function extractCertificateIdFromPdfBuffer(pdfBuffer: Buffer): string | null {
  try {
    const rawLatin = pdfBuffer.toString('latin1');
    const directMatch = rawLatin.match(CERT_ID_REGEX);
    if (directMatch) {
      return directMatch[0];
    }

    // Attempt to inspect zlib-compressed PDF streams
    let offset = 0;
    while (offset < pdfBuffer.length) {
      const streamStart = pdfBuffer.indexOf('stream', offset, 'latin1');
      if (streamStart === -1) break;
      let dataStart = streamStart + 6;
      if (pdfBuffer[dataStart] === 0x0d && pdfBuffer[dataStart + 1] === 0x0a) {
        dataStart += 2;
      } else if (pdfBuffer[dataStart] === 0x0a) {
        dataStart += 1;
      }
      const streamEnd = pdfBuffer.indexOf('endstream', dataStart, 'latin1');
      if (streamEnd === -1) break;

      const compressedSlice = pdfBuffer.subarray(dataStart, streamEnd);
      if (compressedSlice.length > 0 && compressedSlice.length < 2 * 1024 * 1024) {
        try {
          const inflated = zlib.inflateSync(compressedSlice).toString('latin1');
          const match = inflated.match(CERT_ID_REGEX);
          if (match) return match[0];
        } catch {
          // Stream may not be zlib-compressed; skip safely
        }
      }
      offset = streamEnd + 9;
    }
  } catch {
    return null;
  }
  return null;
}

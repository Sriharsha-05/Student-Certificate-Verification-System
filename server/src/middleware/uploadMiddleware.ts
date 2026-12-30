import multer from 'multer';
import { ApiError } from '../utils/ApiError';

const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

export const pdfUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      return cb(new ApiError(400, 'Only PDF documents (.pdf) are allowed', 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

export function assertPdfMagicBytes(buffer: Buffer): void {
  if (!buffer || buffer.length < 5 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new ApiError(400, 'Uploaded file is not a valid PDF binary', 'INVALID_PDF_MAGIC_BYTES');
  }
}

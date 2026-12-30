import { Router } from 'express';
import { verifyById, verifyByPdfUpload } from '../controllers/verificationController';
import { optionalAuthenticate } from '../middleware/authMiddleware';
import { verifyLimiter } from '../middleware/rateLimitMiddleware';
import { pdfUploadMiddleware } from '../middleware/uploadMiddleware';

const router = Router();

router.post(
  '/upload',
  verifyLimiter,
  optionalAuthenticate,
  pdfUploadMiddleware.single('file'),
  verifyByPdfUpload,
);
router.get('/:certificateId', verifyLimiter, optionalAuthenticate, verifyById);

export default router;

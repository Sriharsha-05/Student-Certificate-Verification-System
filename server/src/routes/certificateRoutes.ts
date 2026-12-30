import { Router } from 'express';
import {
  cancelDraft,
  downloadCertificatePdf,
  finalizeCertificate,
  getCertificateDetails,
  getMyCertificates,
  issueCertificateRelayed,
  prepareCertificate,
  revokeCertificate,
  toggleCertificateVisibility,
} from '../controllers/certificateController';
import { authenticate, optionalAuthenticate } from '../middleware/authMiddleware';
import { authorizeRoles } from '../middleware/roleMiddleware';
import { validateBody } from '../middleware/validateMiddleware';
import {
  finalizeCertificateSchema,
  prepareCertificateSchema,
  relayedIssueCertificateSchema,
  revokeCertificateSchema,
  visibilityToggleSchema,
} from '../validators/certificateValidator';

const router = Router();

// Admin / Institutional Issuer operations
router.post(
  '/prepare',
  authenticate,
  authorizeRoles('ADMIN'),
  validateBody(prepareCertificateSchema),
  prepareCertificate,
);
router.post(
  '/finalize',
  authenticate,
  authorizeRoles('ADMIN'),
  validateBody(finalizeCertificateSchema),
  finalizeCertificate,
);
router.delete('/draft/:certificateId', authenticate, authorizeRoles('ADMIN'), cancelDraft);
router.post(
  '/',
  authenticate,
  authorizeRoles('ADMIN'),
  validateBody(relayedIssueCertificateSchema),
  issueCertificateRelayed,
);
router.post(
  '/:certificateId/revoke',
  authenticate,
  authorizeRoles('ADMIN'),
  validateBody(revokeCertificateSchema),
  revokeCertificate,
);

// Student / Owner / Admin operations
router.get('/my', authenticate, getMyCertificates);
router.get('/:certificateId/download', optionalAuthenticate, downloadCertificatePdf);
router.patch(
  '/:certificateId/visibility',
  authenticate,
  validateBody(visibilityToggleSchema),
  toggleCertificateVisibility,
);
router.get('/:certificateId', authenticate, getCertificateDetails);

export default router;

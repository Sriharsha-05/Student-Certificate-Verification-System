import { Request, Response } from 'express';
import { Certificate } from '../models/Certificate';
import { User } from '../models/User';
import { VerificationLog } from '../models/VerificationLog';
import { blockchainService } from '../services/blockchainService';
import { sendSuccess } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getPublicStats = asyncHandler(async (_req: Request, res: Response) => {
  const [
    totalCertificates,
    activeCertificates,
    revokedCertificates,
    totalVerifications,
    registeredStudents,
    distinctUniversities,
    blockchain,
  ] = await Promise.all([
    Certificate.countDocuments(),
    Certificate.countDocuments({ status: 'ACTIVE' }),
    Certificate.countDocuments({ status: 'REVOKED' }),
    VerificationLog.countDocuments(),
    User.countDocuments({ role: 'STUDENT' }),
    Certificate.distinct('universityName'),
    blockchainService.getHealthStatus(),
  ]);

  sendSuccess(res, 200, 'Platform statistics fetched', {
    stats: {
      totalCertificates,
      activeCertificates,
      revokedCertificates,
      totalVerifications,
      registeredStudents,
      institutionsCount: distinctUniversities.length,
    },
    blockchain,
  });
});

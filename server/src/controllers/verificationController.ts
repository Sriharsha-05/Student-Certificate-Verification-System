import { Request, Response } from 'express';
import { Certificate, ICertificate } from '../models/Certificate';
import {
  VerificationLog,
  VerificationMethod,
  VerificationOutcome,
} from '../models/VerificationLog';
import { assertPdfMagicBytes } from '../middleware/uploadMiddleware';
import { blockchainService } from '../services/blockchainService';
import { computeSha256Hex, hashIpAddress } from '../services/hashService';
import { getGatewayUrl } from '../services/ipfsService';
import { extractCertificateIdFromPdfBuffer } from '../services/pdfService';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

interface VerificationResponsePayload {
  status: VerificationOutcome;
  verifiedAt: string;
  method: VerificationMethod;
  message: string;
  certificate?: {
    certificateId: string;
    studentFullName?: string;
    studentNameRedacted: boolean;
    universityName?: string;
    degreeCourse?: string;
    department?: string;
    graduationYear?: number;
    certificateTitle?: string;
    issueDate?: Date;
    issuerAddress: string;
    transactionHash?: string;
    blockNumber?: number;
    networkChainId?: number;
    ipfsCID: string;
    ipfsGatewayUrl: string;
    revokedAt?: string;
    revocationReason?: string;
  };
  cryptographicProof: {
    onChainExists: boolean;
    hashMatches?: boolean;
    uploadedDocumentHash?: string;
    onChainCertificateHash?: string;
    contractAddress: string;
  };
}

function buildPublicCertificateDetails(
  cert: ICertificate | null,
  onChain: {
    certificateId: string;
    issuer: string;
    issuedAt: number;
    isRevoked: boolean;
    revokedAt: number;
    ipfsCID: string;
    revocationReason?: string;
  },
  requester?: Express.Request['user'],
) {
  const isPrivileged =
    requester &&
    (requester.role === 'ADMIN' ||
      (cert &&
        (cert.studentUser?.toString() === requester._id.toString() ||
          (cert.studentEmail && cert.studentEmail === requester.email) ||
          (requester.studentId && cert.studentId === requester.studentId))));

  const canRevealName = Boolean(isPrivileged || cert?.allowPublicNameDisplay);

  return {
    certificateId: cert?.certificateId ?? onChain.certificateId,
    studentFullName: canRevealName ? cert?.studentFullName : undefined,
    studentNameRedacted: !canRevealName,
    universityName: cert?.universityName,
    degreeCourse: cert?.degreeCourse,
    department: cert?.department,
    graduationYear: cert?.graduationYear,
    certificateTitle: cert?.certificateTitle,
    issueDate: cert?.issueDate ?? new Date(onChain.issuedAt * 1000),
    issuerAddress: onChain.issuer,
    transactionHash: cert?.transactionHash,
    blockNumber: cert?.blockNumber,
    networkChainId: cert?.networkChainId,
    ipfsCID: onChain.ipfsCID,
    ipfsGatewayUrl: getGatewayUrl(onChain.ipfsCID),
    revokedAt: onChain.isRevoked
      ? new Date((onChain.revokedAt || 0) * 1000).toISOString()
      : undefined,
    revocationReason: onChain.isRevoked
      ? onChain.revocationReason || cert?.revocationReason
      : undefined,
  };
}

async function logVerification(params: {
  certificateId?: string;
  certificateHashProvided?: string;
  method: VerificationMethod;
  outcome: VerificationOutcome;
  req: Request;
}) {
  await VerificationLog.create({
    certificateId: params.certificateId,
    certificateHashProvided: params.certificateHashProvided,
    method: params.method,
    outcome: params.outcome,
    verifierIpHash: hashIpAddress(params.req.ip || ''),
    verifierUser: params.req.user?._id,
    verifiedAt: new Date(),
  });

  if (params.certificateId && params.outcome !== 'INVALID') {
    await Certificate.updateOne(
      { certificateId: params.certificateId },
      { $inc: { verificationCount: 1 }, $set: { lastVerifiedAt: new Date() } },
    );
  }
}

export const verifyById = asyncHandler(async (req: Request, res: Response) => {
  const certificateId = req.params.certificateId.trim();
  const method: VerificationMethod = req.query.method === 'QR' ? 'QR' : 'ID';
  const contractAddress = blockchainService.getContractAddress();

  const onChainCert = await blockchainService.getCertificateOnChain(certificateId);
  const dbCert = await Certificate.findOne({ certificateId });

  if (!onChainCert) {
    await logVerification({
      certificateId,
      method,
      outcome: 'INVALID',
      req,
    });

    const payload: VerificationResponsePayload = {
      status: 'INVALID',
      verifiedAt: new Date().toISOString(),
      method,
      message:
        'No credential with this Certificate ID is registered on the Ethereum smart contract.',
      cryptographicProof: {
        onChainExists: false,
        contractAddress,
      },
    };
    return sendSuccess(res, 200, 'Verification completed', payload);
  }

  const outcome: VerificationOutcome = onChainCert.isRevoked ? 'REVOKED' : 'VERIFIED';

  await logVerification({
    certificateId,
    method,
    outcome,
    req,
  });

  const payload: VerificationResponsePayload = {
    status: outcome,
    verifiedAt: new Date().toISOString(),
    method,
    message:
      outcome === 'REVOKED'
        ? 'This credential was anchored on Ethereum, but has been permanently revoked by the issuing authority.'
        : 'Credential authenticity verified directly against the Ethereum blockchain.',
    certificate: buildPublicCertificateDetails(dbCert, onChainCert, req.user),
    cryptographicProof: {
      onChainExists: true,
      onChainCertificateHash: onChainCert.certificateHash,
      contractAddress,
    },
  };

  return sendSuccess(res, 200, 'Verification completed', payload);
});

export const verifyByPdfUpload = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file || !req.file.buffer) {
    throw new ApiError(400, 'Please upload a PDF certificate document to verify', 'MISSING_PDF');
  }

  assertPdfMagicBytes(req.file.buffer);
  const uploadedHash = computeSha256Hex(req.file.buffer);
  const contractAddress = blockchainService.getContractAddress();

  const explicitId =
    typeof req.body?.certificateId === 'string' ? req.body.certificateId.trim() : '';
  const extractedId = explicitId || extractCertificateIdFromPdfBuffer(req.file.buffer) || '';

  // Case A: An ID was provided or detected inside the PDF -> verify hash equality against that on-chain record
  if (extractedId) {
    const onChainCert = await blockchainService.getCertificateOnChain(extractedId);
    if (onChainCert) {
      const dbCert = await Certificate.findOne({ certificateId: extractedId });
      const hashMatches = onChainCert.certificateHash === uploadedHash;

      let outcome: VerificationOutcome;
      let message: string;
      if (!hashMatches) {
        outcome = 'TAMPERED';
        message =
          'Document integrity check failed: the uploaded PDF SHA-256 fingerprint does not match the immutable Ethereum record.';
      } else if (onChainCert.isRevoked) {
        outcome = 'REVOKED';
        message =
          'The document fingerprint matches Ethereum, but this credential has been officially revoked.';
      } else {
        outcome = 'VERIFIED';
        message = 'Document SHA-256 fingerprint matches the Ethereum smart contract and is active.';
      }

      await logVerification({
        certificateId: extractedId,
        certificateHashProvided: uploadedHash,
        method: 'PDF_UPLOAD',
        outcome,
        req,
      });

      const payload: VerificationResponsePayload = {
        status: outcome,
        verifiedAt: new Date().toISOString(),
        method: 'PDF_UPLOAD',
        message,
        certificate: buildPublicCertificateDetails(dbCert, onChainCert, req.user),
        cryptographicProof: {
          onChainExists: true,
          hashMatches,
          uploadedDocumentHash: uploadedHash,
          onChainCertificateHash: onChainCert.certificateHash,
          contractAddress,
        },
      };
      return sendSuccess(res, 200, 'Document verification completed', payload);
    }
  }

  // Case B: Pure hash lookup against smart contract (handles authentic PDFs even without ID input)
  const hashResult = await blockchainService.verifyByHashOnChain(uploadedHash);
  if (!hashResult.exists || !hashResult.certificateId) {
    await logVerification({
      certificateId: extractedId || undefined,
      certificateHashProvided: uploadedHash,
      method: 'PDF_UPLOAD',
      outcome: 'INVALID',
      req,
    });

    const payload: VerificationResponsePayload = {
      status: 'INVALID',
      verifiedAt: new Date().toISOString(),
      method: 'PDF_UPLOAD',
      message:
        'Unrecognized credential: no matching SHA-256 fingerprint exists on the Ethereum registry.',
      cryptographicProof: {
        onChainExists: false,
        hashMatches: false,
        uploadedDocumentHash: uploadedHash,
        contractAddress,
      },
    };
    return sendSuccess(res, 200, 'Document verification completed', payload);
  }

  const onChainCert = await blockchainService.getCertificateOnChain(hashResult.certificateId);
  const dbCert = await Certificate.findOne({ certificateId: hashResult.certificateId });

  const outcome: VerificationOutcome = hashResult.isRevoked ? 'REVOKED' : 'VERIFIED';

  await logVerification({
    certificateId: hashResult.certificateId,
    certificateHashProvided: uploadedHash,
    method: 'PDF_UPLOAD',
    outcome,
    req,
  });

  const payload: VerificationResponsePayload = {
    status: outcome,
    verifiedAt: new Date().toISOString(),
    method: 'PDF_UPLOAD',
    message:
      outcome === 'REVOKED'
        ? 'The uploaded PDF matches the blockchain record, but this credential has been permanently revoked.'
        : 'Uploaded PDF is authentic and verified against the Ethereum blockchain.',
    certificate: onChainCert
      ? buildPublicCertificateDetails(dbCert, onChainCert, req.user)
      : undefined,
    cryptographicProof: {
      onChainExists: true,
      hashMatches: true,
      uploadedDocumentHash: uploadedHash,
      onChainCertificateHash: onChainCert?.certificateHash ?? uploadedHash,
      contractAddress,
    },
  };

  return sendSuccess(res, 200, 'Document verification completed', payload);
});

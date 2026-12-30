import crypto from 'crypto';
import { Request, Response } from 'express';
import { Certificate } from '../models/Certificate';
import { CertificateDraft } from '../models/CertificateDraft';
import { TransactionLog } from '../models/TransactionLog';
import { User } from '../models/User';
import { blockchainService } from '../services/blockchainService';
import { computeSha256Hex } from '../services/hashService';
import {
  getGatewayUrl,
  retrievePdfFromIpfs,
  unpinFromIpfs,
  uploadPdfToIpfs,
} from '../services/ipfsService';
import { generateCertificatePdf } from '../services/pdfService';
import {
  generateQrDataUrl,
  generateQrPngBuffer,
  generateVerificationUrl,
} from '../services/qrService';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { escapeRegex } from '../utils/sanitize';

function generateUniqueCertificateId(graduationYear: number): string {
  const randomSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SCVS-${graduationYear}-${randomSuffix}`;
}

async function resolveStudentUser(studentEmail?: string, studentId?: string) {
  const conditions: Record<string, unknown>[] = [];
  if (studentEmail) conditions.push({ email: studentEmail.toLowerCase() });
  if (studentId) conditions.push({ studentId });
  if (conditions.length === 0) return null;
  return User.findOne({ role: 'STUDENT', $or: conditions });
}

export const prepareCertificate = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const input = req.body;
  const certificateId = input.certificateId || generateUniqueCertificateId(input.graduationYear);

  const existingCert = await Certificate.findOne({ certificateId });
  if (existingCert) {
    throw new ApiError(
      409,
      `Certificate ID ${certificateId} is already registered`,
      'DUPLICATE_CERTIFICATE_ID',
    );
  }

  if (blockchainService.isConfigured()) {
    const existsOnChain = await blockchainService
      .getCertificateOnChain(certificateId)
      .catch(() => null);
    if (existsOnChain) {
      throw new ApiError(
        409,
        `Certificate ID ${certificateId} already exists on the Ethereum blockchain`,
        'DUPLICATE_ONCHAIN_CERTIFICATE',
      );
    }
  }

  const issueDate = new Date(input.issueDate);
  const verificationUrl = generateVerificationUrl(certificateId);
  const [qrPngBuffer, qrCodeDataUrl] = await Promise.all([
    generateQrPngBuffer(verificationUrl),
    generateQrDataUrl(verificationUrl),
  ]);

  const pdfBuffer = await generateCertificatePdf({
    certificateId,
    studentFullName: input.studentFullName,
    studentId: input.studentId,
    universityName: input.universityName,
    degreeCourse: input.degreeCourse,
    department: input.department,
    graduationYear: input.graduationYear,
    certificateTitle: input.certificateTitle,
    issueDate,
    qrPngBuffer,
  });

  const certificateHash = computeSha256Hex(pdfBuffer);

  const existingHash = await Certificate.findOne({ certificateHash });
  if (existingHash) {
    throw new ApiError(
      409,
      'A certificate with this identical document hash already exists',
      'DUPLICATE_HASH',
    );
  }

  const ipfsUpload = await uploadPdfToIpfs(pdfBuffer, `${certificateId}.pdf`, {
    certificateId,
    universityName: input.universityName,
    graduationYear: String(input.graduationYear),
  });

  await CertificateDraft.findOneAndUpdate(
    { certificateId },
    {
      certificateId,
      certificateHash,
      ipfsCID: ipfsUpload.cid,
      studentFullName: input.studentFullName,
      studentId: input.studentId,
      studentEmail: input.studentEmail || undefined,
      universityName: input.universityName,
      degreeCourse: input.degreeCourse,
      department: input.department,
      graduationYear: input.graduationYear,
      certificateTitle: input.certificateTitle,
      issueDate,
      allowPublicNameDisplay: input.allowPublicNameDisplay ?? true,
      preparedByUser: req.user._id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
    { upsert: true, new: true },
  );

  const chainConfig = blockchainService.getClientConfig();

  sendSuccess(res, 200, 'Certificate PDF generated, hashed, and pinned to IPFS', {
    certificateId,
    certificateHash,
    ipfsCID: ipfsUpload.cid,
    ipfsGatewayUrl: ipfsUpload.gatewayUrl,
    ipfsProvider: ipfsUpload.provider,
    verificationUrl,
    qrCodeDataUrl,
    pdfBase64: pdfBuffer.toString('base64'),
    contractAddress: chainConfig.contractAddress,
    chainId: chainConfig.chainId,
    relayedSigningEnabled: chainConfig.relayedSigningEnabled,
  });
});

export const finalizeCertificate = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const { certificateId, transactionHash } = req.body;
  const draft = await CertificateDraft.findOne({ certificateId });
  if (!draft) {
    throw new ApiError(
      404,
      'Prepared certificate draft not found or expired. Please prepare the credential again.',
      'DRAFT_NOT_FOUND',
    );
  }

  const existingCert = await Certificate.findOne({ certificateId });
  if (existingCert) {
    throw new ApiError(409, 'Certificate has already been finalized', 'ALREADY_FINALIZED');
  }

  const txSummary = await blockchainService.verifyIssuedTransaction({
    txHash: transactionHash,
    expectedCertificateId: draft.certificateId,
    expectedCertificateHash: draft.certificateHash,
    expectedIpfsCID: draft.ipfsCID,
  });

  const matchedStudent = await resolveStudentUser(draft.studentEmail, draft.studentId);

  const certificate = await Certificate.create({
    certificateId: draft.certificateId,
    certificateHash: draft.certificateHash,
    ipfsCID: draft.ipfsCID,
    studentFullName: draft.studentFullName,
    studentId: draft.studentId,
    studentEmail: draft.studentEmail,
    studentUser: matchedStudent?._id,
    universityName: draft.universityName,
    degreeCourse: draft.degreeCourse,
    department: draft.department,
    graduationYear: draft.graduationYear,
    certificateTitle: draft.certificateTitle,
    issueDate: draft.issueDate,
    issuerAddress: txSummary.fromAddress,
    issuedByUser: req.user._id,
    transactionHash: txSummary.transactionHash,
    blockNumber: txSummary.blockNumber,
    networkChainId: txSummary.chainId,
    status: 'ACTIVE',
    allowPublicNameDisplay: draft.allowPublicNameDisplay,
  });

  await TransactionLog.create({
    type: 'ISSUE',
    certificateId: certificate.certificateId,
    transactionHash: txSummary.transactionHash,
    blockNumber: txSummary.blockNumber,
    fromAddress: txSummary.fromAddress,
    chainId: txSummary.chainId,
    gasUsed: txSummary.gasUsed,
    status: 'CONFIRMED',
  });

  await CertificateDraft.deleteOne({ _id: draft._id });

  const verificationUrl = generateVerificationUrl(certificate.certificateId);
  const qrCodeDataUrl = await generateQrDataUrl(verificationUrl);

  sendSuccess(res, 201, 'Certificate anchored on Ethereum and registered successfully', {
    certificate,
    ipfsGatewayUrl: getGatewayUrl(certificate.ipfsCID),
    verificationUrl,
    qrCodeDataUrl,
  });
});

export const cancelDraft = asyncHandler(async (req: Request, res: Response) => {
  const { certificateId } = req.params;
  const draft = await CertificateDraft.findOneAndDelete({ certificateId });
  if (draft) {
    await unpinFromIpfs(draft.ipfsCID);
  }
  sendSuccess(res, 200, 'Certificate draft discarded cleanly', { certificateId });
});

/**
 * Single-step server-relayed issuance endpoint when ENABLE_RELAYED_SIGNING=true.
 * Rolls back / unpins IPFS cleanly if blockchain transaction fails.
 */
export const issueCertificateRelayed = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const input = req.body;
  const certificateId = input.certificateId || generateUniqueCertificateId(input.graduationYear);

  const existing = await Certificate.findOne({ certificateId });
  if (existing) {
    throw new ApiError(
      409,
      `Certificate ID ${certificateId} is already registered`,
      'DUPLICATE_CERTIFICATE_ID',
    );
  }

  const issueDate = new Date(input.issueDate);
  const verificationUrl = generateVerificationUrl(certificateId);
  const [qrPngBuffer, qrCodeDataUrl] = await Promise.all([
    generateQrPngBuffer(verificationUrl),
    generateQrDataUrl(verificationUrl),
  ]);

  const pdfBuffer = await generateCertificatePdf({
    certificateId,
    studentFullName: input.studentFullName,
    studentId: input.studentId,
    universityName: input.universityName,
    degreeCourse: input.degreeCourse,
    department: input.department,
    graduationYear: input.graduationYear,
    certificateTitle: input.certificateTitle,
    issueDate,
    qrPngBuffer,
  });

  const certificateHash = computeSha256Hex(pdfBuffer);
  const ipfsUpload = await uploadPdfToIpfs(pdfBuffer, `${certificateId}.pdf`, {
    certificateId,
    universityName: input.universityName,
  });

  let txSummary;
  try {
    txSummary = await blockchainService.issueCertificateRelayed({
      certificateHash,
      certificateId,
      ipfsCID: ipfsUpload.cid,
    });
  } catch (error) {
    await unpinFromIpfs(ipfsUpload.cid);
    throw error;
  }

  const matchedStudent = await resolveStudentUser(input.studentEmail, input.studentId);

  const certificate = await Certificate.create({
    certificateId,
    certificateHash,
    ipfsCID: ipfsUpload.cid,
    studentFullName: input.studentFullName,
    studentId: input.studentId,
    studentEmail: input.studentEmail || undefined,
    studentUser: matchedStudent?._id,
    universityName: input.universityName,
    degreeCourse: input.degreeCourse,
    department: input.department,
    graduationYear: input.graduationYear,
    certificateTitle: input.certificateTitle,
    issueDate,
    issuerAddress: txSummary.fromAddress,
    issuedByUser: req.user._id,
    transactionHash: txSummary.transactionHash,
    blockNumber: txSummary.blockNumber,
    networkChainId: txSummary.chainId,
    status: 'ACTIVE',
    allowPublicNameDisplay: input.allowPublicNameDisplay ?? true,
  });

  await TransactionLog.create({
    type: 'ISSUE',
    certificateId: certificate.certificateId,
    transactionHash: txSummary.transactionHash,
    blockNumber: txSummary.blockNumber,
    fromAddress: txSummary.fromAddress,
    chainId: txSummary.chainId,
    gasUsed: txSummary.gasUsed,
    status: 'CONFIRMED',
  });

  sendSuccess(res, 201, 'Certificate issued and recorded on blockchain', {
    certificate,
    ipfsGatewayUrl: ipfsUpload.gatewayUrl,
    verificationUrl,
    qrCodeDataUrl,
  });
});

export const getMyCertificates = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const ownerConditions: Record<string, unknown>[] = [
    { studentUser: req.user._id },
    { studentEmail: req.user.email },
  ];
  if (req.user.studentId) {
    ownerConditions.push({ studentId: req.user.studentId });
  }

  const query: Record<string, unknown> = { $or: ownerConditions };

  const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
  if (status === 'ACTIVE' || status === 'REVOKED') {
    query.status = status;
  }

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    query.$and = [
      {
        $or: [
          { certificateId: safeRegex },
          { certificateTitle: safeRegex },
          { degreeCourse: safeRegex },
          { universityName: safeRegex },
        ],
      },
    ];
  }

  const certificates = await Certificate.find(query).sort({ createdAt: -1 });
  const enriched = certificates.map((cert) => ({
    ...cert.toObject(),
    ipfsGatewayUrl: getGatewayUrl(cert.ipfsCID),
    verificationUrl: generateVerificationUrl(cert.certificateId),
  }));

  sendSuccess(res, 200, 'Student certificates fetched', { certificates: enriched });
});

export const getCertificateDetails = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const { certificateId } = req.params;
  const cert = await Certificate.findOne({ certificateId });
  if (!cert) {
    throw new ApiError(404, 'Certificate not found', 'CERTIFICATE_NOT_FOUND');
  }

  const isOwner =
    cert.studentUser?.toString() === req.user._id.toString() ||
    (cert.studentEmail && cert.studentEmail === req.user.email) ||
    (req.user.studentId && cert.studentId === req.user.studentId);

  if (req.user.role !== 'ADMIN' && !isOwner) {
    throw new ApiError(
      403,
      'You do not have permission to view this certificate record',
      'FORBIDDEN',
    );
  }

  const verificationUrl = generateVerificationUrl(cert.certificateId);
  const qrCodeDataUrl = await generateQrDataUrl(verificationUrl);

  sendSuccess(res, 200, 'Certificate details retrieved', {
    certificate: {
      ...cert.toObject(),
      ipfsGatewayUrl: getGatewayUrl(cert.ipfsCID),
      verificationUrl,
      qrCodeDataUrl,
    },
  });
});

export const downloadCertificatePdf = asyncHandler(async (req: Request, res: Response) => {
  const { certificateId } = req.params;
  const cert = await Certificate.findOne({ certificateId });
  if (!cert) {
    throw new ApiError(404, 'Certificate not found', 'CERTIFICATE_NOT_FOUND');
  }

  const isOwner =
    req.user &&
    (cert.studentUser?.toString() === req.user._id.toString() ||
      (cert.studentEmail && cert.studentEmail === req.user.email) ||
      (req.user.studentId && cert.studentId === req.user.studentId));
  const isAdmin = req.user?.role === 'ADMIN';

  if (!isAdmin && !isOwner && !cert.allowPublicNameDisplay) {
    throw new ApiError(
      403,
      'Access to download this private credential PDF is restricted to the student or issuer',
      'DOCUMENT_ACCESS_RESTRICTED',
    );
  }

  const pdfBuffer = await retrievePdfFromIpfs(cert.ipfsCID);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${cert.certificateId}.pdf"`);
  res.setHeader('X-Certificate-Hash', cert.certificateHash);
  res.send(pdfBuffer);
});

export const toggleCertificateVisibility = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const { certificateId } = req.params;
  const cert = await Certificate.findOne({ certificateId });
  if (!cert) {
    throw new ApiError(404, 'Certificate not found', 'CERTIFICATE_NOT_FOUND');
  }

  const isOwner =
    cert.studentUser?.toString() === req.user._id.toString() ||
    (cert.studentEmail && cert.studentEmail === req.user.email) ||
    (req.user.studentId && cert.studentId === req.user.studentId);

  if (req.user.role !== 'ADMIN' && !isOwner) {
    throw new ApiError(
      403,
      'Not authorized to update visibility for this certificate',
      'FORBIDDEN',
    );
  }

  cert.allowPublicNameDisplay = req.body.allowPublicNameDisplay;
  await cert.save();

  sendSuccess(res, 200, 'Public visibility preference updated', { certificate: cert });
});

export const revokeCertificate = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  const { certificateId } = req.params;
  const { reason, transactionHash } = req.body;

  const cert = await Certificate.findOne({ certificateId });
  if (!cert) {
    throw new ApiError(404, 'Certificate not found', 'CERTIFICATE_NOT_FOUND');
  }
  if (cert.status === 'REVOKED') {
    throw new ApiError(409, 'Certificate is already permanently revoked', 'ALREADY_REVOKED');
  }

  const txSummary = transactionHash
    ? await blockchainService.verifyRevokedTransaction({
        txHash: transactionHash,
        expectedCertificateId: certificateId,
      })
    : await blockchainService.revokeCertificateRelayed({
        certificateId,
        reason,
      });

  cert.status = 'REVOKED';
  cert.revocationReason = reason;
  cert.revokedAt = new Date(txSummary.revokedAt * 1000);
  cert.revokedByAddress = txSummary.fromAddress;
  cert.revocationTxHash = txSummary.transactionHash;
  await cert.save();

  await TransactionLog.create({
    type: 'REVOKE',
    certificateId: cert.certificateId,
    transactionHash: txSummary.transactionHash,
    blockNumber: txSummary.blockNumber,
    fromAddress: txSummary.fromAddress,
    chainId: txSummary.chainId,
    gasUsed: txSummary.gasUsed,
    status: 'CONFIRMED',
  });

  sendSuccess(res, 200, 'Certificate permanently revoked on Ethereum and indexed', {
    certificate: cert,
  });
});

export type UserRole = 'ADMIN' | 'STUDENT' | 'VERIFIER';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  studentId?: string;
  institution?: string;
  department?: string;
  walletAddress?: string;
  createdAt: string;
}

export type CertificateStatus = 'ACTIVE' | 'REVOKED';

export interface CertificateRecord {
  _id: string;
  certificateId: string;
  certificateHash: string;
  ipfsCID: string;
  ipfsGatewayUrl?: string;
  verificationUrl?: string;
  qrCodeDataUrl?: string;
  studentFullName: string;
  studentId: string;
  studentEmail?: string;
  universityName: string;
  degreeCourse: string;
  department: string;
  graduationYear: number;
  certificateTitle: string;
  issueDate: string;
  issuerAddress: string;
  transactionHash: string;
  blockNumber: number;
  networkChainId: number;
  status: CertificateStatus;
  allowPublicNameDisplay: boolean;
  revocationReason?: string;
  revokedAt?: string;
  revokedByAddress?: string;
  revocationTxHash?: string;
  verificationCount: number;
  lastVerifiedAt?: string;
  createdAt: string;
}

export interface PreparedCertificateResponse {
  certificateId: string;
  certificateHash: string;
  ipfsCID: string;
  ipfsGatewayUrl: string;
  ipfsProvider: 'pinata' | 'local';
  verificationUrl: string;
  qrCodeDataUrl: string;
  pdfBase64: string;
  contractAddress: string;
  chainId: number;
  relayedSigningEnabled: boolean;
}

export type VerificationOutcome = 'VERIFIED' | 'INVALID' | 'TAMPERED' | 'REVOKED';

export interface VerificationResult {
  status: VerificationOutcome;
  verifiedAt: string;
  method: 'ID' | 'QR' | 'PDF_UPLOAD';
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
    issueDate?: string;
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

export interface PublicStatsResponse {
  stats: {
    totalCertificates: number;
    activeCertificates: number;
    revokedCertificates: number;
    totalVerifications: number;
    registeredStudents: number;
    institutionsCount: number;
  };
  blockchain: {
    connected: boolean;
    chainId: number | null;
    blockNumber: number | null;
    contractAddress: string;
  };
}

export interface TransactionLogItem {
  _id: string;
  type: 'ISSUE' | 'REVOKE';
  certificateId: string;
  transactionHash: string;
  blockNumber: number;
  fromAddress: string;
  chainId: number;
  gasUsed?: string;
  status: 'CONFIRMED' | 'FAILED';
  createdAt: string;
}

export interface AdminAnalyticsResponse {
  metrics: {
    totalCertificates: number;
    activeCertificates: number;
    revokedCertificates: number;
    totalVerifications: number;
    authenticVerifications: number;
    registeredStudents: number;
    registeredVerifiers: number;
  };
  issuanceSeries: { label: string; issued: number; verified: number }[];
  recentTransactions: TransactionLogItem[];
  blockchain: {
    connected: boolean;
    chainId: number | null;
    blockNumber: number | null;
    contractAddress: string;
  };
}

export interface StudentSummary {
  id: string;
  fullName: string;
  email: string;
  studentId?: string;
  institution?: string;
  department?: string;
  createdAt: string;
  totalCertificates: number;
  activeCertificates: number;
  revokedCertificates: number;
}

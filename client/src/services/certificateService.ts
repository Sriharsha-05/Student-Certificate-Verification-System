import { apiRequest } from './api';
import { API_BASE_URL, TOKEN_STORAGE_KEY } from '../utils/constants';
import {
  AdminAnalyticsResponse,
  CertificateRecord,
  PreparedCertificateResponse,
  PublicStatsResponse,
  StudentSummary,
  TransactionLogItem,
  VerificationResult,
} from '../types';
import { IssueCertificateFormValues } from '../utils/validators';

export const certificateService = {
  getPublicStats: () => apiRequest<PublicStatsResponse>('/stats/public'),

  verifyById: (certificateId: string, method: 'ID' | 'QR' = 'ID') =>
    apiRequest<VerificationResult>(
      `/verify/${encodeURIComponent(certificateId)}?method=${encodeURIComponent(method)}`,
    ),

  verifyByPdfUpload: (file: File, certificateId?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (certificateId && certificateId.trim()) {
      formData.append('certificateId', certificateId.trim());
    }
    return apiRequest<VerificationResult>('/verify/upload', {
      method: 'POST',
      body: formData,
    });
  },

  prepareCertificate: (values: IssueCertificateFormValues) =>
    apiRequest<PreparedCertificateResponse>('/certificates/prepare', {
      method: 'POST',
      body: JSON.stringify({
        ...values,
        certificateId: values.certificateId || undefined,
      }),
    }),

  finalizeCertificate: (certificateId: string, transactionHash: string) =>
    apiRequest<{
      certificate: CertificateRecord;
      ipfsGatewayUrl: string;
      verificationUrl: string;
      qrCodeDataUrl: string;
    }>('/certificates/finalize', {
      method: 'POST',
      body: JSON.stringify({ certificateId, transactionHash }),
    }),

  cancelDraft: (certificateId: string) =>
    apiRequest<{ certificateId: string }>(
      `/certificates/draft/${encodeURIComponent(certificateId)}`,
      {
        method: 'DELETE',
      },
    ),

  issueRelayedCertificate: (values: IssueCertificateFormValues) =>
    apiRequest<{
      certificate: CertificateRecord;
      ipfsGatewayUrl: string;
      verificationUrl: string;
      qrCodeDataUrl: string;
    }>('/certificates', {
      method: 'POST',
      body: JSON.stringify({
        ...values,
        certificateId: values.certificateId || undefined,
      }),
    }),

  getMyCertificates: (params?: { search?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    const qs = query.toString();
    return apiRequest<{ certificates: CertificateRecord[] }>(
      `/certificates/my${qs ? `?${qs}` : ''}`,
    );
  },

  getCertificateDetails: (certificateId: string) =>
    apiRequest<{ certificate: CertificateRecord }>(
      `/certificates/${encodeURIComponent(certificateId)}`,
    ),

  toggleVisibility: (certificateId: string, allowPublicNameDisplay: boolean) =>
    apiRequest<{ certificate: CertificateRecord }>(
      `/certificates/${encodeURIComponent(certificateId)}/visibility`,
      {
        method: 'PATCH',
        body: JSON.stringify({ allowPublicNameDisplay }),
      },
    ),

  revokeCertificate: (certificateId: string, reason: string, transactionHash?: string) =>
    apiRequest<{ certificate: CertificateRecord }>(
      `/certificates/${encodeURIComponent(certificateId)}/revoke`,
      {
        method: 'POST',
        body: JSON.stringify({ reason, ...(transactionHash ? { transactionHash } : {}) }),
      },
    ),

  getAdminAnalytics: () => apiRequest<AdminAnalyticsResponse>('/admin/analytics'),

  listAdminCertificates: (params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return apiRequest<{
      certificates: CertificateRecord[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    }>(`/admin/certificates${qs ? `?${qs}` : ''}`);
  },

  listStudents: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return apiRequest<{ students: StudentSummary[] }>(`/admin/students${qs}`);
  },

  listTransactions: (limit = 20) =>
    apiRequest<{ transactions: TransactionLogItem[] }>(`/admin/transactions?limit=${limit}`),

  async downloadCertificatePdf(certificateId: string): Promise<void> {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    const res = await fetch(
      `${API_BASE_URL}/certificates/${encodeURIComponent(certificateId)}/download`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    );
    if (!res.ok) {
      throw new Error('Failed to download certificate PDF');
    }
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = `${certificateId}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  },
};

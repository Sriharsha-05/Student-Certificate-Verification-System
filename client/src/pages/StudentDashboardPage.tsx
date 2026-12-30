import React, { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Search,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { certificateService } from '../services/certificateService';
import { CertificateRecord } from '../types';
import { useToast } from '../contexts/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate, getEtherscanTxUrl, truncateMiddle } from '../utils/formatters';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { CertificateCard } from '../components/certificates/CertificateCard';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CopyButton } from '../components/ui/CopyButton';

export const StudentDashboardPage: React.FC = () => {
  const { pushToast } = useToast();
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'REVOKED'>('ALL');
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);
  const [updatingVisibility, setUpdatingVisibility] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchCertificates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await certificateService.getMyCertificates({
        search: debouncedSearch,
        status: statusFilter,
      });
      setCertificates(data.certificates);
    } catch (error) {
      pushToast({
        title: 'Failed to load credentials',
        description: error instanceof Error ? error.message : 'Unable to fetch certificates',
        tone: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, pushToast]);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const handleDownload = async (cert: CertificateRecord) => {
    try {
      await certificateService.downloadCertificatePdf(cert.certificateId);
      pushToast({ title: `Downloading ${cert.certificateId}.pdf`, tone: 'success' });
    } catch (error) {
      pushToast({
        title: 'Download failed',
        description: error instanceof Error ? error.message : 'Could not download PDF',
        tone: 'error',
      });
    }
  };

  const handleToggleVisibility = async (cert: CertificateRecord) => {
    setUpdatingVisibility(true);
    try {
      const nextValue = !cert.allowPublicNameDisplay;
      const res = await certificateService.toggleVisibility(cert.certificateId, nextValue);
      setCertificates((prev) =>
        prev.map((c) =>
          c.certificateId === cert.certificateId ? { ...c, ...res.certificate } : c,
        ),
      );
      setSelectedCert((prev) => (prev ? { ...prev, ...res.certificate } : null));
      pushToast({
        title: nextValue ? 'Public name visibility enabled' : 'Public name visibility redacted',
        tone: 'info',
      });
    } catch (error) {
      pushToast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Unable to update privacy setting',
        tone: 'error',
      });
    } finally {
      setUpdatingVisibility(false);
    }
  };

  const activeCount = certificates.filter((c) => c.status === 'ACTIVE').length;
  const revokedCount = certificates.filter((c) => c.status === 'REVOKED').length;

  const selectedVerifyUrl = selectedCert
    ? selectedCert.verificationUrl ||
      `${window.location.origin}/verify/${encodeURIComponent(selectedCert.certificateId)}`
    : '';

  return (
    <DashboardLayout
      title="My Academic Credentials"
      subtitle="Download tamper-evident PDFs, inspect Ethereum proofs, and share verification QR links."
    >
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Total Credentials</p>
          <p className="mt-1 text-2xl font-bold text-white">{certificates.length}</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Active & Verified</p>
          <p className="mt-1 text-2xl font-bold text-emerald-400">{activeCount}</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400">Revoked</p>
          <p className="mt-1 text-2xl font-bold text-rose-400">{revokedCount}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID, degree, or university..."
            className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex gap-2">
          {(['ALL', 'ACTIVE', 'REVOKED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === status
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-navy-950 text-slate-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Gallery */}
      <div className="mt-6">
        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
        ) : certificates.length === 0 ? (
          <EmptyState
            icon={<Award className="h-7 w-7" />}
            title="No credentials found"
            description="Credentials issued to your email address or Student ID will appear automatically in this gallery."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {certificates.map((cert) => (
              <CertificateCard
                key={cert._id}
                certificate={cert}
                onPreview={setSelectedCert}
                onDownload={handleDownload}
              />
            ))}
          </div>
        )}
      </div>

      {/* Inline Certificate Preview & QR Modal */}
      <Modal
        isOpen={Boolean(selectedCert)}
        onClose={() => setSelectedCert(null)}
        title="Credential Proof & Preview"
        subtitle={selectedCert ? `Certificate ID: ${selectedCert.certificateId}` : undefined}
        maxWidthClass="max-w-3xl"
      >
        {selectedCert && (
          <div>
            <div className="rounded-xl border-2 border-blue-500/40 bg-gradient-to-br from-slate-50 via-white to-blue-50 p-6 text-slate-900 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                    {selectedCert.universityName}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500">
                    Blockchain-Anchored Academic Credential
                  </p>
                </div>
                <Badge tone={selectedCert.status === 'REVOKED' ? 'rose' : 'emerald'} dot>
                  {selectedCert.status === 'REVOKED' ? 'REVOKED ON-CHAIN' : 'AUTHENTIC ON-CHAIN'}
                </Badge>
              </div>

              <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {selectedCert.certificateTitle}
                  </p>
                  <h3 className="text-2xl font-bold text-slate-900">
                    {selectedCert.studentFullName}
                  </h3>
                  <p className="text-sm font-medium text-slate-700">{selectedCert.degreeCourse}</p>
                  <p className="text-xs text-slate-600">
                    Department of {selectedCert.department} • Student ID:{' '}
                    <span className="font-mono font-semibold">{selectedCert.studentId}</span> •
                    Class of {selectedCert.graduationYear}
                  </p>
                  <p className="pt-1 text-xs text-slate-500">
                    Issued {formatDate(selectedCert.issueDate)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-center rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  <QRCodeSVG value={selectedVerifyUrl} size={108} level="H" />
                  <span className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Scan to Verify
                  </span>
                </div>
              </div>
            </div>

            {selectedCert.status === 'REVOKED' && selectedCert.revocationReason && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <p className="font-semibold">Permanently Revoked</p>
                  <p className="mt-0.5">Reason: {selectedCert.revocationReason}</p>
                </div>
              </div>
            )}

            <div className="mt-5 grid gap-3 rounded-xl border border-slate-800 bg-navy-900 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-slate-400">SHA-256 Hash</p>
                <div className="mt-1 flex items-center gap-2 font-mono text-slate-200">
                  <span>{truncateMiddle(selectedCert.certificateHash, 12, 10)}</span>
                  <CopyButton value={selectedCert.certificateHash} />
                </div>
              </div>
              <div>
                <p className="text-slate-400">IPFS CID</p>
                <div className="mt-1 flex items-center gap-2 font-mono text-slate-200">
                  <span>{truncateMiddle(selectedCert.ipfsCID, 10, 8)}</span>
                  <CopyButton value={selectedCert.ipfsCID} />
                </div>
              </div>
              <div>
                <p className="text-slate-400">Issuer Wallet</p>
                <p className="mt-1 font-mono text-slate-200">
                  {truncateMiddle(selectedCert.issuerAddress, 10, 8)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Transaction Proof</p>
                <div className="mt-1 flex items-center gap-2 font-mono text-slate-200">
                  <span>{truncateMiddle(selectedCert.transactionHash, 10, 8)}</span>
                  {getEtherscanTxUrl(selectedCert.transactionHash, selectedCert.networkChainId) && (
                    <a
                      href={
                        getEtherscanTxUrl(
                          selectedCert.transactionHash,
                          selectedCert.networkChainId,
                        ) || '#'
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                    >
                      <span>Explorer</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
              <div className="flex flex-wrap gap-2">
                <CopyButton value={selectedVerifyUrl} label="Copy Share Link" />
                <Button
                  size="sm"
                  variant="outline"
                  isLoading={updatingVisibility}
                  onClick={() => handleToggleVisibility(selectedCert)}
                  leftIcon={
                    selectedCert.allowPublicNameDisplay ? (
                      <Eye className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                    )
                  }
                >
                  {selectedCert.allowPublicNameDisplay ? 'Name Public' : 'Name Redacted'}
                </Button>
              </div>

              <div className="flex gap-2">
                <a
                  href={selectedVerifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-200 hover:bg-white/5"
                >
                  <Share2 className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Open Verify Page</span>
                </a>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleDownload(selectedCert)}
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  Download PDF
                </Button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
              <span>Downloaded PDF matches the exact SHA-256 fingerprint anchored on-chain.</span>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

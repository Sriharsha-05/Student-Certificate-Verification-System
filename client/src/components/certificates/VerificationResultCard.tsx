import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  AlertOctagon,
  ExternalLink,
  Clock,
  Lock,
} from 'lucide-react';
import { VerificationOutcome, VerificationResult } from '../../types';
import {
  formatDate,
  formatDateTime,
  getEtherscanTxUrl,
  truncateMiddle,
} from '../../utils/formatters';
import { CopyButton } from '../ui/CopyButton';
import { Badge } from '../ui/Badge';

const OUTCOME_STYLE: Record<
  VerificationOutcome,
  {
    banner: string;
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    badgeTone: 'emerald' | 'rose' | 'amber' | 'slate';
  }
> = {
  VERIFIED: {
    banner: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100',
    icon: ShieldCheck,
    title: 'VERIFIED — Authentic Academic Credential',
    badgeTone: 'emerald',
  },
  REVOKED: {
    banner: 'border-amber-500/45 bg-amber-500/10 text-amber-100',
    icon: ShieldAlert,
    title: 'REVOKED — Credential Officially Withdrawn',
    badgeTone: 'amber',
  },
  TAMPERED: {
    banner: 'border-rose-500/50 bg-rose-500/15 text-rose-100',
    icon: AlertOctagon,
    title: 'TAMPERED — Document Hash Mismatch Detected',
    badgeTone: 'rose',
  },
  INVALID: {
    banner: 'border-rose-500/40 bg-rose-950/50 text-rose-100',
    icon: ShieldX,
    title: 'INVALID — Certificate Not Registered On-Chain',
    badgeTone: 'rose',
  },
};

export const VerificationResultCard: React.FC<{ result: VerificationResult }> = ({ result }) => {
  const style = OUTCOME_STYLE[result.status];
  const Icon = style.icon;
  const cert = result.certificate;
  const etherscanUrl = getEtherscanTxUrl(cert?.transactionHash, cert?.networkChainId);

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <div className={`rounded-2xl border p-5 sm:p-6 ${style.banner}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="rounded-xl bg-black/25 p-2.5">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight">{style.title}</h2>
                <Badge tone={style.badgeTone}>{result.status}</Badge>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed opacity-90">{result.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs opacity-80 shrink-0">
            <Clock className="h-3.5 w-3.5" />
            <span>{formatDateTime(result.verifiedAt)}</span>
          </div>
        </div>
      </div>

      {/* Credential Details when registered */}
      {cert && (
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Verified Credential Record
            </h3>
            <span className="font-mono text-xs text-cyan-400">{cert.certificateId}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-slate-400">Student Name</p>
              {cert.studentNameRedacted ? (
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-amber-300">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Protected by Student Privacy Setting</span>
                </p>
              ) : (
                <p className="mt-1 text-sm font-semibold text-white">
                  {cert.studentFullName || '—'}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs text-slate-400">Institution</p>
              <p className="mt-1 text-sm font-semibold text-white">
                {cert.universityName || 'Verified Institution'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Degree / Course</p>
              <p className="mt-1 text-sm font-semibold text-white">
                {cert.degreeCourse || cert.certificateTitle || '—'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Department & Class</p>
              <p className="mt-1 text-sm text-slate-200">
                {cert.department || '—'} {cert.graduationYear ? `• ${cert.graduationYear}` : ''}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Issue Date</p>
              <p className="mt-1 text-sm text-slate-200">{formatDate(cert.issueDate)}</p>
            </div>

            <div>
              <p className="text-xs text-slate-400">Issuer Wallet Address</p>
              <div className="mt-1 flex items-center gap-2 font-mono text-xs text-slate-200">
                <span>{truncateMiddle(cert.issuerAddress, 10, 8)}</span>
                <CopyButton value={cert.issuerAddress} />
              </div>
            </div>
          </div>

          {result.status === 'REVOKED' && (
            <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
              <p className="font-semibold">
                Revocation Timestamp: {formatDateTime(cert.revokedAt)}
              </p>
              {cert.revocationReason && (
                <p className="mt-1 text-amber-100/90">Audit Reason: {cert.revocationReason}</p>
              )}
            </div>
          )}

          <div className="mt-5 grid gap-3 border-t border-slate-800 pt-4 text-xs sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-navy-950/70 p-3">
              <p className="text-slate-400">Blockchain Transaction Proof</p>
              <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-slate-200">
                <span>
                  {cert.transactionHash
                    ? truncateMiddle(cert.transactionHash, 10, 8)
                    : 'On-Chain Confirmed'}
                </span>
                {etherscanUrl && (
                  <a
                    href={etherscanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                  >
                    <span>View on Etherscan</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-navy-950/70 p-3">
              <p className="text-slate-400">IPFS Document Reference</p>
              <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-slate-200">
                <span>{truncateMiddle(cert.ipfsCID, 10, 8)}</span>
                <a
                  href={cert.ipfsGatewayUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                >
                  <span>Open IPFS PDF</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cryptographic Hash Comparison Diagnostic */}
      <div className="glass-card rounded-2xl p-5 text-xs">
        <p className="font-semibold uppercase tracking-wider text-slate-400">
          Cryptographic Integrity Proof
        </p>
        <div className="mt-3 space-y-2 font-mono">
          {result.cryptographicProof.uploadedDocumentHash && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-navy-950 px-3 py-2">
              <span className="text-slate-400">Uploaded PDF SHA-256:</span>
              <span
                className={
                  result.cryptographicProof.hashMatches ? 'text-emerald-300' : 'text-rose-300'
                }
              >
                {result.cryptographicProof.uploadedDocumentHash}
              </span>
            </div>
          )}
          {result.cryptographicProof.onChainCertificateHash && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-navy-950 px-3 py-2">
              <span className="text-slate-400">On-Chain SHA-256:</span>
              <span className="text-cyan-300">
                {result.cryptographicProof.onChainCertificateHash}
              </span>
            </div>
          )}
          {result.cryptographicProof.contractAddress && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-navy-950 px-3 py-2">
              <span className="text-slate-400">Smart Contract:</span>
              <span className="text-slate-300">{result.cryptographicProof.contractAddress}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

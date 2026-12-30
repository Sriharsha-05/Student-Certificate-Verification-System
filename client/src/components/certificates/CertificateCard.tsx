import React from 'react';
import {
  Award,
  Download,
  ExternalLink,
  Eye,
  ShieldCheck,
  ShieldX,
  Calendar,
  Building2,
} from 'lucide-react';
import { CertificateRecord } from '../../types';
import { formatDate, getEtherscanTxUrl, truncateMiddle } from '../../utils/formatters';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CopyButton } from '../ui/CopyButton';

interface CertificateCardProps {
  certificate: CertificateRecord;
  onPreview: (cert: CertificateRecord) => void;
  onDownload: (cert: CertificateRecord) => void;
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  certificate,
  onPreview,
  onDownload,
}) => {
  const isRevoked = certificate.status === 'REVOKED';
  const etherscanUrl = getEtherscanTxUrl(certificate.transactionHash, certificate.networkChainId);

  return (
    <div className="glass-card flex flex-col justify-between rounded-2xl p-5 transition hover:border-blue-500/40">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-600/15 text-cyan-400">
            <Award className="h-5 w-5" />
          </div>
          <Badge tone={isRevoked ? 'rose' : 'emerald'} dot>
            {isRevoked ? 'REVOKED' : 'ACTIVE'}
          </Badge>
        </div>

        <h3 className="mt-4 text-base font-semibold text-white">{certificate.certificateTitle}</h3>
        <p className="mt-1 text-sm text-cyan-300">{certificate.degreeCourse}</p>

        <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-3.5 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">{certificate.universityName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>
              Issued {formatDate(certificate.issueDate)} • Class of {certificate.graduationYear}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isRevoked ? (
              <ShieldX className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            )}
            <span className="font-mono text-slate-300">{certificate.certificateId}</span>
            <CopyButton value={certificate.certificateId} className="ml-auto" />
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-slate-800 bg-navy-950/70 p-2.5 text-[11px] font-mono text-slate-400">
          <div className="flex items-center justify-between gap-2">
            <span>Tx: {truncateMiddle(certificate.transactionHash, 8, 6)}</span>
            {etherscanUrl && (
              <a
                href={etherscanUrl}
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

      <div className="mt-5 flex items-center gap-2 border-t border-slate-800/80 pt-4">
        <Button
          size="sm"
          variant="secondary"
          className="flex-1"
          onClick={() => onPreview(certificate)}
          leftIcon={<Eye className="h-3.5 w-3.5" />}
        >
          Preview & QR
        </Button>
        <Button
          size="sm"
          variant="primary"
          className="flex-1"
          onClick={() => onDownload(certificate)}
          leftIcon={<Download className="h-3.5 w-3.5" />}
        >
          PDF
        </Button>
      </div>
    </div>
  );
};

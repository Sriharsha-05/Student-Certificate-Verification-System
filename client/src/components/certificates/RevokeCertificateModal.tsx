import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { CertificateRecord } from '../../types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface RevokeCertificateModalProps {
  certificate: CertificateRecord | null;
  onClose: () => void;
  onConfirmRevoke: (certificateId: string, reason: string, useMetaMask: boolean) => Promise<void>;
  hasWallet: boolean;
  relayedEnabled?: boolean;
}

export const RevokeCertificateModal: React.FC<RevokeCertificateModalProps> = ({
  certificate,
  onClose,
  onConfirmRevoke,
  hasWallet,
  relayedEnabled = true,
}) => {
  const [reason, setReason] = useState('');
  const [useMetaMask, setUseMetaMask] = useState(hasWallet);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!certificate) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setError('Please enter a formal audit reason (minimum 5 characters).');
      return;
    }
    setError('');
    setIsSubmitting(true);
    try {
      await onConfirmRevoke(certificate.certificateId, reason.trim(), useMetaMask);
      setReason('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Revocation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(certificate)}
      onClose={onClose}
      title="Revoke Academic Credential"
      subtitle={`Certificate ID: ${certificate.certificateId} • ${certificate.studentFullName}`}
      maxWidthClass="max-w-lg"
    >
      <div className="mb-4 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
        <p>
          Revocation is permanently recorded on Ethereum. Public verification links and QR scans
          will immediately report this certificate as <strong>REVOKED</strong>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Official Revocation Reason
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Clerical degree title error or academic misconduct determination"
            className="w-full rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-navy-900 p-3 text-xs">
          <span className="text-slate-300">Signing Method</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setUseMetaMask(true)}
              className={`rounded-lg px-2.5 py-1 font-medium ${
                useMetaMask ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              MetaMask Wallet
            </button>
            {relayedEnabled && (
              <button
                type="button"
                onClick={() => setUseMetaMask(false)}
                className={`rounded-lg px-2.5 py-1 font-medium ${
                  !useMetaMask ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                Institutional Signer
              </button>
            )}
          </div>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" isLoading={isSubmitting}>
            Confirm Permanent Revocation
          </Button>
        </div>
      </form>
    </Modal>
  );
};

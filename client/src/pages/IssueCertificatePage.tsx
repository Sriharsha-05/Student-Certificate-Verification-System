import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { QRCodeSVG } from 'qrcode.react';
import {
  FileCheck2,
  CheckCircle2,
  ExternalLink,
  Download,
  Wallet,
  ShieldCheck,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';
import { certificateService } from '../services/certificateService';
import { web3Service } from '../services/web3Service';
import { useWeb3 } from '../contexts/Web3Context';
import { useToast } from '../contexts/ToastContext';
import { CertificateRecord } from '../types';
import { issueCertificateFormSchema, IssueCertificateFormValues } from '../utils/validators';
import { getEtherscanTxUrl, truncateMiddle } from '../utils/formatters';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Button } from '../components/ui/Button';
import { CopyButton } from '../components/ui/CopyButton';

type IssuanceStep = 'IDLE' | 'PREPARING' | 'SIGNING' | 'FINALIZING' | 'COMPLETED';

export const IssueCertificatePage: React.FC = () => {
  const { account, connect, hasProvider } = useWeb3();
  const { pushToast } = useToast();

  const [signingMode, setSigningMode] = useState<'metamask' | 'relayed'>(
    hasProvider ? 'metamask' : 'relayed',
  );
  const [step, setStep] = useState<IssuanceStep>('IDLE');
  const [errorMsg, setErrorMsg] = useState('');
  const [issuedResult, setIssuedResult] = useState<{
    certificate: CertificateRecord;
    ipfsGatewayUrl: string;
    verificationUrl: string;
  } | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IssueCertificateFormValues>({
    resolver: zodResolver(issueCertificateFormSchema),
    defaultValues: {
      universityName: 'Stanford Institute of Technology',
      graduationYear: new Date().getFullYear(),
      issueDate: new Date().toISOString().split('T')[0],
      certificateTitle: 'Bachelor of Technology',
      allowPublicNameDisplay: true,
    },
  });

  const watched = watch();

  const onSubmit = async (values: IssueCertificateFormValues) => {
    setErrorMsg('');
    setIssuedResult(null);

    if (signingMode === 'relayed') {
      setStep('PREPARING');
      try {
        const res = await certificateService.issueRelayedCertificate(values);
        setIssuedResult(res);
        setStep('COMPLETED');
        pushToast({
          title: 'Credential Issued On-Chain',
          description: `Certificate ${res.certificate.certificateId} anchored successfully.`,
          tone: 'success',
        });
      } catch (err) {
        setStep('IDLE');
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Blockchain issuance failed. No certificate record was created.',
        );
      }
      return;
    }

    // Primary MetaMask Non-Custodial Flow
    let preparedCertId = '';
    try {
      setStep('PREPARING');
      const signerAddress = account || (await connect());
      const prepared = await certificateService.prepareCertificate(values);
      preparedCertId = prepared.certificateId;

      setStep('SIGNING');
      const tx = await web3Service.issueCertificateWithMetaMask({
        account: signerAddress,
        certificateHash: prepared.certificateHash,
        certificateId: prepared.certificateId,
        ipfsCID: prepared.ipfsCID,
        contractAddress: prepared.contractAddress,
      });

      setStep('FINALIZING');
      const finalized = await certificateService.finalizeCertificate(
        prepared.certificateId,
        tx.transactionHash,
      );

      setIssuedResult(finalized);
      setStep('COMPLETED');
      pushToast({
        title: 'Credential Anchored on Ethereum',
        description: `${finalized.certificate.certificateId} verified & saved.`,
        tone: 'success',
      });
    } catch (err) {
      if (preparedCertId) {
        await certificateService.cancelDraft(preparedCertId).catch(() => undefined);
      }
      setStep('IDLE');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Transaction rejected or failed on-chain. No misleading certificate record was created.',
      );
    }
  };

  const previewUrl = `${window.location.origin}/verify/${watched.certificateId || 'SCVS-PREVIEW'}`;

  return (
    <DashboardLayout
      title="Issue Academic Certificate"
      subtitle="Generate PDF, calculate SHA-256 fingerprint, pin to Pinata IPFS, and anchor on Ethereum."
      actions={
        <Link to="/admin">
          <Button size="sm" variant="outline" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
            Back to Registry
          </Button>
        </Link>
      }
    >
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Issuance Form */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <h2 className="text-sm font-semibold text-white">Credential Details</h2>
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-navy-950 p-1 text-xs">
              <button
                type="button"
                onClick={() => setSigningMode('metamask')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition ${
                  signingMode === 'metamask'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>MetaMask</span>
              </button>
              <button
                type="button"
                onClick={() => setSigningMode('relayed')}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  signingMode === 'relayed'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Institutional Signer
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Student Full Name
                </label>
                <input
                  type="text"
                  {...register('studentFullName')}
                  placeholder="Aarav Sharma"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.studentFullName && (
                  <p className="mt-1 text-xs text-rose-400">{errors.studentFullName.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Student ID
                </label>
                <input
                  type="text"
                  {...register('studentId')}
                  placeholder="STU-2025-1042"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.studentId && (
                  <p className="mt-1 text-xs text-rose-400">{errors.studentId.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Student Email (Optional — auto-links dashboard)
                </label>
                <input
                  type="email"
                  {...register('studentEmail')}
                  placeholder="aarav.sharma@student.edu"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.studentEmail && (
                  <p className="mt-1 text-xs text-rose-400">{errors.studentEmail.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  University / Institution
                </label>
                <input
                  type="text"
                  {...register('universityName')}
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
                {errors.universityName && (
                  <p className="mt-1 text-xs text-rose-400">{errors.universityName.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Certificate Title
                </label>
                <input
                  type="text"
                  {...register('certificateTitle')}
                  placeholder="Bachelor of Technology"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
                {errors.certificateTitle && (
                  <p className="mt-1 text-xs text-rose-400">{errors.certificateTitle.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Degree / Course
                </label>
                <input
                  type="text"
                  {...register('degreeCourse')}
                  placeholder="B.Tech in Computer Science & Engineering"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.degreeCourse && (
                  <p className="mt-1 text-xs text-rose-400">{errors.degreeCourse.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Department
                </label>
                <input
                  type="text"
                  {...register('department')}
                  placeholder="Computer Science"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.department && (
                  <p className="mt-1 text-xs text-rose-400">{errors.department.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Graduation Year
                </label>
                <input
                  type="number"
                  {...register('graduationYear')}
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
                {errors.graduationYear && (
                  <p className="mt-1 text-xs text-rose-400">{errors.graduationYear.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Issue Date
                </label>
                <input
                  type="date"
                  {...register('issueDate')}
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Custom Certificate ID (Optional)
                </label>
                <input
                  type="text"
                  {...register('certificateId')}
                  placeholder="Auto-generated if empty"
                  className="h-10 w-full rounded-xl border border-slate-700 bg-navy-950 px-3.5 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {errors.certificateId && (
                  <p className="mt-1 text-xs text-rose-400">{errors.certificateId.message}</p>
                )}
              </div>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-navy-950/70 px-3.5 py-2.5 text-xs text-slate-300">
              <input
                type="checkbox"
                {...register('allowPublicNameDisplay')}
                className="h-4 w-4 rounded border-slate-600 bg-navy-900 text-cyan-500"
              />
              <span>Permit student full name to display on public verification pages</span>
            </label>

            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                type="submit"
                size="lg"
                isLoading={step !== 'IDLE' && step !== 'COMPLETED'}
                leftIcon={<FileCheck2 className="h-4 w-4" />}
              >
                {step === 'PREPARING'
                  ? 'Generating PDF & Pinning to IPFS...'
                  : step === 'SIGNING'
                    ? 'Awaiting MetaMask Signature...'
                    : step === 'FINALIZING'
                      ? 'Confirming Ethereum Receipt...'
                      : 'Issue & Anchor Certificate'}
              </Button>
              {issuedResult && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIssuedResult(null);
                    setStep('IDLE');
                    reset();
                  }}
                >
                  Issue Another
                </Button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Live Preview & Issuance Confirmation */}
        <div className="space-y-6 lg:col-span-5">
          <div className="glass-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Live Certificate Preview
              </span>
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
            </div>

            <div className="rounded-xl border-2 border-blue-500/30 bg-gradient-to-br from-slate-50 via-white to-blue-50 p-5 text-slate-900">
              <p className="text-[10px] font-bold uppercase tracking-widest text-blue-700">
                {watched.universityName || 'INSTITUTION NAME'}
              </p>
              <p className="mt-2 text-lg font-bold text-slate-900">
                {watched.certificateTitle || 'Academic Certificate'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Conferred upon</p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-950">
                {watched.studentFullName || 'Student Full Name'}
              </p>
              <p className="mt-2 text-xs font-medium text-slate-700">
                {watched.degreeCourse || 'Degree / Course Name'}
              </p>
              <div className="mt-4 flex items-end justify-between border-t border-slate-200 pt-3">
                <div className="text-[10px] text-slate-500">
                  <p>ID: {watched.studentId || 'STU-XXXX'}</p>
                  <p>
                    {watched.department || 'Department'} • Class of {watched.graduationYear || 2025}
                  </p>
                </div>
                <QRCodeSVG
                  value={issuedResult?.verificationUrl || previewUrl}
                  size={56}
                  level="M"
                />
              </div>
            </div>
          </div>

          {/* Issuance Proof Card on Success */}
          {issuedResult && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                <CheckCircle2 className="h-5 w-5" />
                <span>Credential Anchored & Verified</span>
              </div>

              <div className="mt-4 space-y-2 font-mono text-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Certificate ID:</span>
                  <div className="flex items-center gap-1.5">
                    <span>{issuedResult.certificate.certificateId}</span>
                    <CopyButton value={issuedResult.certificate.certificateId} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">Tx Hash:</span>
                  <div className="flex items-center gap-1.5">
                    <span>{truncateMiddle(issuedResult.certificate.transactionHash, 8, 6)}</span>
                    <a
                      href={
                        getEtherscanTxUrl(
                          issuedResult.certificate.transactionHash,
                          issuedResult.certificate.networkChainId,
                        ) || '#'
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-300"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">IPFS CID:</span>
                  <span>{truncateMiddle(issuedResult.certificate.ipfsCID, 8, 6)}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    certificateService.downloadCertificatePdf(
                      issuedResult.certificate.certificateId,
                    )
                  }
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                >
                  Download PDF
                </Button>
                <Link to={`/verify/${issuedResult.certificate.certificateId}`}>
                  <Button size="sm" variant="secondary">
                    Open Public Verification
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import jsQR from 'jsqr';
import {
  Search,
  FileUp,
  QrCode,
  Camera,
  Upload,
  CheckCircle2,
  Loader2,
  FileText,
  XCircle,
} from 'lucide-react';
import { certificateService } from '../services/certificateService';
import { VerificationResult } from '../types';
import { computeFileSha256Hex } from '../utils/crypto';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Button } from '../components/ui/Button';
import { VerificationResultCard } from '../components/certificates/VerificationResultCard';

type VerifyTab = 'id' | 'upload' | 'qr';

function extractCertificateIdFromQrText(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/verify\/([A-Za-z0-9_-]+)/);
  if (match && match[1]) return decodeURIComponent(match[1]);
  return trimmed;
}

export const VerifyPage: React.FC = () => {
  const { certificateId: routeCertId } = useParams<{ certificateId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab: VerifyTab = searchParams.get('mode') === 'upload' ? 'upload' : 'id';
  const [activeTab, setActiveTab] = useState<VerifyTab>(initialTab);
  const [inputCertId, setInputCertId] = useState(routeCertId || '');
  const [optionalCertId, setOptionalCertId] = useState('');
  const [selectedPdf, setSelectedPdf] = useState<File | null>(null);
  const [localPdfHash, setLocalPdfHash] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<VerificationResult | null>(null);

  // Camera QR Scanner refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const runVerifyById = useCallback(async (id: string, method: 'ID' | 'QR' = 'ID') => {
    const cleanId = id.trim();
    if (!cleanId) {
      setError('Enter a Certificate ID to verify.');
      return;
    }
    setError('');
    setIsVerifying(true);
    try {
      const data = await certificateService.verifyById(cleanId, method);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Verification request failed');
    } finally {
      setIsVerifying(false);
    }
  }, []);

  useEffect(() => {
    if (routeCertId) {
      setActiveTab('id');
      setInputCertId(routeCertId);
      runVerifyById(routeCertId, 'ID');
    }
  }, [routeCertId, runVerifyById]);

  const handleIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCertId.trim();
    if (!clean) {
      setError('Enter a Certificate ID.');
      return;
    }
    if (clean !== routeCertId) {
      navigate(`/verify/${encodeURIComponent(clean)}`);
    } else {
      runVerifyById(clean, 'ID');
    }
  };

  const handlePdfSelect = async (file: File | null) => {
    setError('');
    setSelectedPdf(file);
    setLocalPdfHash('');
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Please select a valid .pdf certificate document.');
      setSelectedPdf(null);
      return;
    }
    const sha = await computeFileSha256Hex(file);
    setLocalPdfHash(sha);
  };

  const handlePdfVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPdf) {
      setError('Please upload a certificate PDF file first.');
      return;
    }
    setError('');
    setIsVerifying(true);
    try {
      const data = await certificateService.verifyByPdfUpload(selectedPdf, optionalCertId);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'PDF verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const startCameraScan = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setError('Unable to access camera. You can upload a QR code image below instead.');
    }
  };

  useEffect(() => {
    if (!cameraActive) return;
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState !== 4) return;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height);
      if (decoded?.data) {
        const extracted = extractCertificateIdFromQrText(decoded.data);
        stopCamera();
        setInputCertId(extracted);
        runVerifyById(extracted, 'QR');
      }
    }, 350);

    return () => window.clearInterval(interval);
  }, [cameraActive, stopCamera, runVerifyById]);

  const handleQrImageUpload = async (file: File | null) => {
    if (!file) return;
    setError('');
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded?.data) {
          const extracted = extractCertificateIdFromQrText(decoded.data);
          setInputCertId(extracted);
          runVerifyById(extracted, 'QR');
        } else {
          setError('No readable QR code was found in the uploaded image.');
        }
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError('Could not read the uploaded image file.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Independent Public Verification
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Verify Academic Credential Authenticity
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400">
            Query the Ethereum smart contract directly by Certificate ID, uploaded PDF document
            fingerprint, or QR code.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="mt-8 grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-navy-950 p-1.5">
          {[
            { id: 'id' as const, label: 'Certificate ID', icon: Search },
            { id: 'upload' as const, label: 'Upload PDF', icon: FileUp },
            { id: 'qr' as const, label: 'Scan QR Code', icon: QrCode },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setError('');
                  if (tab.id !== 'qr') stopCamera();
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Verification Panel */}
        <div className="glass-card mt-5 rounded-2xl p-6 sm:p-8">
          {activeTab === 'id' && (
            <form onSubmit={handleIdSubmit} className="space-y-4">
              <label className="block text-xs font-medium text-slate-300">
                Enter Certificate Identifier
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={inputCertId}
                  onChange={(e) => setInputCertId(e.target.value)}
                  placeholder="SCVS-2025-A1B2C3D4"
                  className="h-12 flex-1 rounded-xl border border-slate-700 bg-navy-950 px-4 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                <Button type="submit" size="lg" isLoading={isVerifying}>
                  Verify On-Chain
                </Button>
              </div>
            </form>
          )}

          {activeTab === 'upload' && (
            <form onSubmit={handlePdfVerify} className="space-y-5">
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.files?.[0] || null;
                  handlePdfSelect(dropped);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-navy-950/70 px-6 py-10 text-center transition hover:border-cyan-500/60"
              >
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => handlePdfSelect(e.target.files?.[0] || null)}
                />
                {selectedPdf ? (
                  <>
                    <FileText className="h-10 w-10 text-cyan-400" />
                    <p className="mt-3 text-sm font-semibold text-white">{selectedPdf.name}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {(selectedPdf.size / 1024).toFixed(1)} KB • Click or drop to replace
                    </p>
                    {localPdfHash && (
                      <p className="mt-3 rounded-lg border border-slate-800 bg-navy-900 px-3 py-1.5 font-mono text-[11px] text-cyan-300">
                        Browser SHA-256: {localPdfHash}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <Upload className="h-10 w-10 text-slate-400" />
                    <p className="mt-3 text-sm font-semibold text-white">
                      Drop certificate PDF here or click to browse
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      PDF max 5 MB • Tampered documents are immediately flagged
                    </p>
                  </>
                )}
              </label>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Certificate ID (Optional — improves tamper diagnostics if PDF metadata was
                  altered)
                </label>
                <input
                  type="text"
                  value={optionalCertId}
                  onChange={(e) => setOptionalCertId(e.target.value)}
                  placeholder="Optional: SCVS-2025-..."
                  className="h-11 w-full rounded-xl border border-slate-700 bg-navy-950 px-4 font-mono text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <Button type="submit" size="lg" isLoading={isVerifying} className="w-full">
                Verify Document Cryptographic Hash
              </Button>
            </form>
          )}

          {activeTab === 'qr' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-300">
                  Scan a credential QR code using your device camera or upload a QR screenshot.
                </p>
                {!cameraActive ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={startCameraScan}
                    leftIcon={<Camera className="h-4 w-4" />}
                  >
                    Start Camera
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={stopCamera}
                    leftIcon={<XCircle className="h-4 w-4" />}
                  >
                    Stop Camera
                  </Button>
                )}
              </div>

              {cameraActive && (
                <div className="overflow-hidden rounded-xl border border-cyan-500/40 bg-black">
                  <video
                    ref={videoRef}
                    className="mx-auto max-h-72 w-full object-contain"
                    muted
                    playsInline
                  />
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              )}

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-navy-950/70 p-6 text-center transition hover:border-cyan-500/50">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleQrImageUpload(e.target.files?.[0] || null)}
                />
                <QrCode className="h-8 w-8 text-cyan-400" />
                <p className="mt-2 text-sm font-medium text-white">Upload QR Code Image</p>
                <p className="text-xs text-slate-400">PNG, JPG, or screenshot containing QR code</p>
              </label>
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
              {error}
            </div>
          )}
        </div>

        {/* Loading State */}
        {isVerifying && (
          <div className="mt-8 flex items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-navy-850 p-8 text-sm text-slate-300">
            <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
            <span>Querying Ethereum smart contract & comparing SHA-256 fingerprint...</span>
          </div>
        )}

        {/* Verification Output */}
        {!isVerifying && result && (
          <div className="mt-8">
            <div className="mb-3 flex items-center gap-2 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Live Verification Complete ({result.method})</span>
            </div>
            <VerificationResultCard result={result} />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

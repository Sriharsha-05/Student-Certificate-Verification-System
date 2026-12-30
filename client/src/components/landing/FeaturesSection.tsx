import React from 'react';
import { ShieldAlert, FileSearch, Lock, QrCode, Layers, UserCheck } from 'lucide-react';

const FEATURES = [
  {
    title: 'Byte-Level Tamper Detection',
    description:
      'Any modification to a single character, grade, or date alters the SHA-256 fingerprint and immediately flags the uploaded PDF as TAMPERED.',
    icon: FileSearch,
  },
  {
    title: 'Zero On-Chain Personal Data',
    description:
      'Sensitive student details never touch public blockchain state. Ethereum stores strictly the bytes32 fingerprint, CID, issuer, and revocation status.',
    icon: Lock,
  },
  {
    title: 'Instant Permanent Revocation',
    description:
      'Authorized registrars can permanently revoke erroneous or fraudulent credentials on-chain with a recorded audit reason.',
    icon: ShieldAlert,
  },
  {
    title: 'Mobile-Ready QR Verification',
    description:
      'Every issued PDF includes a high-error-correction QR code pointing straight to /verify/CERTIFICATE_ID for instant mobile validation.',
    icon: QrCode,
  },
  {
    title: 'Pinata IPFS Content Addressing',
    description:
      'Issued certificates are pinned to IPFS so documents remain content-addressed, verifiable, and independent of proprietary silos.',
    icon: Layers,
  },
  {
    title: 'Role-Based Institutional Governance',
    description:
      'Strict JWT + OpenZeppelin AccessControl separation ensures only authorized university wallets can issue or revoke credentials.',
    icon: UserCheck,
  },
];

export const FeaturesSection: React.FC = () => {
  return (
    <section className="border-y border-slate-800/70 bg-navy-950/60 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Engineered for Academic Integrity
          </h2>
          <p className="mt-3 text-sm text-slate-400 sm:text-base">
            Built with production security boundaries across the browser, Express REST API, MongoDB
            indexing layer, Pinata IPFS, and Solidity smart contracts.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="glass-card rounded-2xl p-6 transition hover:-translate-y-0.5 hover:border-cyan-500/35"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

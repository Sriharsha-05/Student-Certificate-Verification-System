import React from 'react';
import { motion } from 'framer-motion';
import { FileCheck2, Fingerprint, Database, QrCode } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Author & Seal PDF Credential',
    description:
      'Authorized university registrars input graduate metadata. CertiChain generates an institutional PDF embedded with a unique QR verification link.',
    icon: FileCheck2,
  },
  {
    step: '02',
    title: 'SHA-256 Hash & Pinata IPFS',
    description:
      'A deterministic 256-bit cryptographic digest is computed over the sealed PDF, then the document is pinned to decentralized IPFS storage via Pinata.',
    icon: Fingerprint,
  },
  {
    step: '03',
    title: 'Anchor Proof on Ethereum',
    description:
      'The administrator signs the smart contract transaction via MetaMask. Only the hash, CID, timestamp, and issuer address are stored on-chain.',
    icon: Database,
  },
  {
    step: '04',
    title: 'Instant Public & QR Verification',
    description:
      'Employers or universities scan the QR code, enter the ID, or drop the PDF file to verify authenticity and revocation status in real time.',
    icon: QrCode,
  },
];

export const HowItWorksSection: React.FC = () => {
  return (
    <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
          Cryptographic Lifecycle
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          How Decentralized Verification Works
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
          Every credential flows through a four-stage tamper-evident pipeline connecting PDF
          generation, IPFS pinning, and Ethereum smart contract verification.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              className="glass-card relative rounded-2xl p-6 transition hover:border-blue-500/40"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/15 text-cyan-400 border border-blue-500/25">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-semibold text-slate-500">{item.step}</span>
              </div>
              <h3 className="mt-5 text-base font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.description}</p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

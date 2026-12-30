import React from 'react';
import { ShieldCheck, KeyRound, EyeOff, CheckCircle2 } from 'lucide-react';

const GUARANTEES = [
  'OpenZeppelin AccessControl & ReentrancyGuard smart contract protection',
  'Duplicate certificate ID and duplicate document hash prevention on-chain',
  'PDF magic-byte verification, MIME checks, and strict 5 MB upload bounds',
  'Backend transaction receipt validation before recording issued status',
  'Student privacy control to redact full name on public verification pages',
  'Zero private keys or Pinata API secrets ever exposed to frontend bundles',
];

export const SecurityTrustSection: React.FC = () => {
  return (
    <section id="security" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Defense-in-Depth Architecture
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Blockchain as the Single Source of Truth
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-400 sm:text-base">
            Databases can be compromised or silently altered; Ethereum state transitions cannot.
            CertiChain verifies every credential query directly against the deployed Solidity smart
            contract before reporting authenticity.
          </p>

          <ul className="mt-6 space-y-3">
            {GUARANTEES.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-6 sm:p-8 shadow-glow">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-cyan-400" />
              <span className="text-sm font-semibold text-white">
                On-Chain Verification Proof Model
              </span>
            </div>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
              CertificateVerification.sol
            </span>
          </div>

          <div className="mt-5 space-y-3 font-mono text-xs">
            <div className="rounded-xl border border-slate-800 bg-navy-950 p-3.5">
              <p className="text-slate-500">// Stored immutably on Ethereum</p>
              <p className="mt-1 text-cyan-300">
                certificateHash: <span className="text-slate-300">bytes32(SHA-256 PDF)</span>
              </p>
              <p className="text-cyan-300">
                ipfsCID: <span className="text-slate-300">&quot;QmYwAPJz...&quot;</span>
              </p>
              <p className="text-cyan-300">
                issuer: <span className="text-slate-300">0xf39F...2266 (ISSUER_ROLE)</span>
              </p>
              <p className="text-cyan-300">
                isRevoked: <span className="text-emerald-400">false</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-800 bg-navy-900 p-3">
                <div className="flex items-center gap-2 text-blue-400">
                  <KeyRound className="h-4 w-4" />
                  <span className="font-sans text-xs font-semibold">MetaMask Signing</span>
                </div>
                <p className="mt-1 font-sans text-[11px] text-slate-400">
                  Non-custodial transaction signing directly by authorized university wallets.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-navy-900 p-3">
                <div className="flex items-center gap-2 text-cyan-400">
                  <EyeOff className="h-4 w-4" />
                  <span className="font-sans text-xs font-semibold">Privacy Preserved</span>
                </div>
                <p className="mt-1 font-sans text-[11px] text-slate-400">
                  Zero personal student names, emails, or transcripts stored on-chain.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

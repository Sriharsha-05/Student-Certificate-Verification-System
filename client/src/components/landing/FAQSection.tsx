import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'How does CertiChain detect if a certificate PDF was modified?',
    a: 'During issuance, CertiChain computes the SHA-256 hash of the final generated PDF and records that 32-byte digest on the Ethereum smart contract. When anyone uploads a PDF for verification, we recalculate its SHA-256 hash and compare it against the immutable on-chain hash—even a 1-byte alteration produces a completely different hash and triggers a TAMPERED alert.',
  },
  {
    q: 'Is personal student data stored publicly on the Ethereum blockchain?',
    a: 'No. Only the cryptographic SHA-256 document hash, unique Certificate ID, IPFS CID, issuer wallet address, issuance timestamp, and revocation flag are stored on-chain. Student names, emails, and academic metadata remain off-chain with configurable public display privacy.',
  },
  {
    q: 'Who is permitted to issue or revoke academic credentials?',
    a: 'Only authenticated university administrators holding an authorized wallet granted ISSUER_ROLE on the CertificateVerification smart contract can issue or revoke certificates. Public users, employers, and students cannot mutate blockchain state.',
  },
  {
    q: 'What happens if a certificate is revoked after graduation?',
    a: 'When an administrator revokes a certificate on-chain with an audit reason, the smart contract updates isRevoked to true permanently. Public ID lookups, QR scans, and PDF uploads immediately display REVOKED along with the revocation timestamp.',
  },
  {
    q: 'Can employers verify a credential without creating an account?',
    a: 'Yes. Public verification by Certificate ID, QR code URL (/verify/CERTIFICATE_ID), or PDF upload requires no login and queries the blockchain directly.',
  },
];

export const FAQSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">FAQ</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="mt-10 space-y-3">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="glass-card overflow-hidden rounded-2xl transition">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
              >
                <span className="text-sm font-semibold text-white sm:text-base">{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? 'rotate-180 text-cyan-400' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-800/80 px-6 py-4 text-sm leading-relaxed text-slate-400">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

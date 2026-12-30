import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Github, Lock, Globe } from 'lucide-react';
import { NETWORK_NAME } from '../../utils/constants';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-navy-950">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-white">CertiChain</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              Enterprise-grade decentralized academic credential registry built on Ethereum smart
              contracts, Pinata IPFS storage, and SHA-256 cryptographic fingerprinting.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-navy-850 px-3 py-1">
                <Globe className="h-3.5 w-3.5 text-cyan-400" />
                {NETWORK_NAME}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-navy-850 px-3 py-1">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                Zero On-Chain PII
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/verify" className="transition hover:text-white">
                  Verify a Credential
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-white">
                  Institutional Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-white">
                  Student & Verifier Signup
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="transition hover:text-white">
                  Architecture Flow
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Engineering
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/#security" className="transition hover:text-white">
                  Security Guarantees
                </Link>
              </li>
              <li>
                <Link to="/#tech-stack" className="transition hover:text-white">
                  Technology Stack
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/Sriharsha-05/Student-Certificate-Verification-System"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-white"
                >
                  <Github className="h-4 w-4" />
                  <span>GitHub Repository</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} CertiChain — Student Certificate Verification System.</p>
          <p>Anchored with Solidity • Verified via SHA-256 & IPFS</p>
        </div>
      </div>
    </footer>
  );
};

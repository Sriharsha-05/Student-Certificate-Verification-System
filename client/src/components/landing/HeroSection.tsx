import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, FileUp, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import { AnimatedBlockchainBg } from './AnimatedBlockchainBg';
import { Button } from '../ui/Button';

export const HeroSection: React.FC = () => {
  const [certId, setCertId] = useState('');
  const navigate = useNavigate();

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = certId.trim();
    if (!trimmed) {
      navigate('/verify');
      return;
    }
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  };

  return (
    <section className="relative overflow-hidden border-b border-slate-800/70 bg-navy-900 pb-20 pt-16 sm:pb-28 sm:pt-24">
      <AnimatedBlockchainBg />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-4xl text-center"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ethereum Smart Contracts + Pinata IPFS + SHA-256 Proof</span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Trust Every Credential.{' '}
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-blue-500 bg-clip-text text-transparent">
              Verify Every Achievement.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            A decentralized certificate verification platform powered by Ethereum and IPFS. Verify
            academic credentials instantly with cryptographic security and complete transparency.
          </p>

          {/* Primary Verification Search Bar */}
          <form
            onSubmit={handleQuickVerify}
            className="mx-auto mt-10 max-w-2xl rounded-2xl border border-slate-700/80 bg-navy-850/90 p-2 shadow-glow backdrop-blur-xl"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={certId}
                  onChange={(e) => setCertId(e.target.value)}
                  placeholder="Enter Certificate ID (e.g. SCVS-2025-A1B2C3D4)"
                  aria-label="Certificate ID"
                  className="h-12 w-full rounded-xl bg-transparent pl-11 pr-4 font-mono text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
              <Button
                type="submit"
                size="lg"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="shrink-0"
              >
                Verify Credential
              </Button>
            </div>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm">
            <Link
              to="/verify?mode=upload"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-navy-850/70 px-4 py-2.5 font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
            >
              <FileUp className="h-4 w-4 text-cyan-400" />
              <span>Upload PDF to Verify</span>
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-transparent px-4 py-2.5 font-medium text-slate-300 transition hover:text-cyan-300"
            >
              <ShieldCheck className="h-4 w-4 text-blue-400" />
              <span>Institution & Student Portal</span>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

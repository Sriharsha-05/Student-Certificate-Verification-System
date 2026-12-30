import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldQuestion, ArrowLeft } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Button } from '../components/ui/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <Navbar />
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-navy-850 text-cyan-400">
          <ShieldQuestion className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-3xl font-bold text-white">Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-400">
          The route you requested does not exist on CertiChain.
        </p>
        <Link to="/" className="mt-6">
          <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>Back to Home</Button>
        </Link>
      </div>
    </div>
  );
};

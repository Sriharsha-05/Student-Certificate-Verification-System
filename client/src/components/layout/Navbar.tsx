import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Wallet,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useWeb3 } from '../../contexts/Web3Context';
import { useToast } from '../../contexts/ToastContext';
import { truncateMiddle } from '../../utils/formatters';
import { Button } from '../ui/Button';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { account, isWrongNetwork, connect, switchToTargetNetwork, isConnecting } = useWeb3();
  const { pushToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const dashboardPath =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'STUDENT' ? '/student' : '/verify';

  const handleWalletClick = async () => {
    try {
      if (account && isWrongNetwork) {
        await switchToTargetNetwork();
        pushToast({ title: 'Network switched', tone: 'success' });
      } else if (!account) {
        const addr = await connect();
        pushToast({
          title: 'MetaMask Connected',
          description: `Active address: ${truncateMiddle(addr)}`,
          tone: 'success',
        });
      }
    } catch (error) {
      pushToast({
        title: 'Wallet Action Failed',
        description: error instanceof Error ? error.message : 'Unable to connect MetaMask',
        tone: 'error',
      });
    }
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
    pushToast({ title: 'Signed out safely', tone: 'info' });
  };

  const navLinks = [
    { label: 'Verify Credential', to: '/verify' },
    { label: 'How It Works', to: '/#how-it-works' },
    { label: 'Security', to: '/#security' },
    { label: 'FAQ', to: '/#faq' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-navy-900/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 shadow-lg shadow-blue-600/25">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white">CertiChain</span>
            <span className="ml-2 hidden rounded-md border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 sm:inline-block">
              Web3
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`text-sm font-medium transition ${
                  isActive ? 'text-cyan-400' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={handleWalletClick}
            disabled={isConnecting}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              account
                ? isWrongNetwork
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-800/70 text-slate-200 hover:border-blue-500/50 hover:text-white'
            }`}
          >
            {account ? (
              isWrongNetwork ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Switch Network</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span className="font-mono">{truncateMiddle(account, 6, 4)}</span>
                </>
              )
            ) : (
              <>
                <Wallet className="h-3.5 w-3.5 text-cyan-400" />
                <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
              </>
            )}
          </button>

          {isAuthenticated && user ? (
            <>
              <Link
                to={dashboardPath}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>
                  {user.role === 'ADMIN'
                    ? 'Admin Console'
                    : user.role === 'STUDENT'
                      ? 'My Credentials'
                      : 'Verifier Portal'}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700/80 px-2.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex h-8 items-center justify-center rounded-lg px-3 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex h-8 items-center justify-center rounded-lg border border-blue-400/20 bg-gradient-to-r from-blue-600 to-cyan-500 px-3 text-xs font-medium text-white shadow-lg shadow-blue-600/20 transition hover:from-blue-500 hover:to-cyan-400"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-300 hover:bg-white/5 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-navy-900 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-1 border-t border-slate-800" />
            <Button
              size="sm"
              variant="outline"
              onClick={handleWalletClick}
              leftIcon={<Wallet className="h-4 w-4" />}
            >
              {account ? truncateMiddle(account, 6, 4) : 'Connect MetaMask'}
            </Button>
            {isAuthenticated && user ? (
              <>
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                  <Button size="sm" variant="primary" className="w-full">
                    Open Dashboard
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={handleLogout} className="w-full">
                  Sign Out
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button size="sm" variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button size="sm" variant="primary" className="w-full">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

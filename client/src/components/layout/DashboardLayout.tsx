import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ShieldCheck,
  Award,
  SearchCheck,
  Wallet,
  LogOut,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useWeb3 } from '../../contexts/Web3Context';
import { useToast } from '../../contexts/ToastContext';
import { truncateMiddle, getNetworkLabel } from '../../utils/formatters';
import { Badge } from '../ui/Badge';

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  subtitle,
  actions,
  children,
}) => {
  const { user, logout } = useAuth();
  const { account, chainId, isWrongNetwork, isAuthorizedIssuer, connect, switchToTargetNetwork } =
    useWeb3();
  const { pushToast } = useToast();
  const location = useLocation();

  const navItems =
    user?.role === 'ADMIN'
      ? [
          { label: 'Overview & Records', to: '/admin', icon: LayoutDashboard },
          { label: 'Issue Certificate', to: '/admin/issue', icon: FilePlus2 },
          { label: 'Public Verifier', to: '/verify', icon: SearchCheck },
        ]
      : [
          { label: 'My Credentials', to: '/student', icon: Award },
          { label: 'Public Verifier', to: '/verify', icon: SearchCheck },
        ];

  const handleConnect = async () => {
    try {
      if (account && isWrongNetwork) {
        await switchToTargetNetwork();
        pushToast({ title: 'Switched to target network', tone: 'success' });
      } else {
        const addr = await connect();
        pushToast({
          title: 'Wallet Connected',
          description: truncateMiddle(addr),
          tone: 'success',
        });
      }
    } catch (error) {
      pushToast({
        title: 'Wallet Error',
        description: error instanceof Error ? error.message : 'MetaMask connection failed',
        tone: 'error',
      });
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100 lg:flex">
      {/* Sidebar */}
      <aside className="border-b border-slate-800/80 bg-navy-950 lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500">
              <ShieldCheck className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-bold text-white">CertiChain</span>
          </Link>
          <Badge tone={user?.role === 'ADMIN' ? 'blue' : 'cyan'}>{user?.role}</Badge>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-blue-600/15 text-cyan-300 border border-blue-500/30'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-slate-800/80 p-4 lg:block">
          <div className="rounded-xl border border-slate-800 bg-navy-850 p-3">
            <p className="truncate text-xs font-semibold text-white">{user?.fullName}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
            {user?.institution && (
              <p className="mt-1 truncate text-[11px] text-cyan-400">{user.institution}</p>
            )}
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 py-2 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <header className="border-b border-slate-800/80 bg-navy-900/80 px-4 py-4 backdrop-blur-md sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h1>
              {subtitle && <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {user?.role === 'ADMIN' && (
                <button
                  type="button"
                  onClick={handleConnect}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    account
                      ? isWrongNetwork
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                        : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-cyan-500/50'
                  }`}
                >
                  {account ? (
                    isWrongNetwork ? (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Wrong Network ({getNetworkLabel(chainId)})</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span className="font-mono">{truncateMiddle(account, 6, 4)}</span>
                        {isAuthorizedIssuer && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-200">
                            ISSUER
                          </span>
                        )}
                      </>
                    )
                  ) : (
                    <>
                      <Wallet className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Connect MetaMask</span>
                    </>
                  )}
                </button>
              )}
              {actions}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
};

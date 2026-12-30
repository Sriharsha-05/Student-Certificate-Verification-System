import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, ShieldAlert, Users, Activity } from 'lucide-react';
import { certificateService } from '../../services/certificateService';
import { PublicStatsResponse } from '../../types';
import { Skeleton } from '../ui/Skeleton';

export const LiveStatsBar: React.FC = () => {
  const [data, setData] = useState<PublicStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    certificateService
      .getPublicStats()
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch(() => {
        if (mounted) setData(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const cards = [
    {
      label: 'Certificates Issued',
      value: data?.stats.totalCertificates ?? 0,
      icon: Award,
      tone: 'text-blue-400',
    },
    {
      label: 'Total Verifications',
      value: data?.stats.totalVerifications ?? 0,
      icon: CheckCircle2,
      tone: 'text-emerald-400',
    },
    {
      label: 'Active Credentials',
      value: data?.stats.activeCertificates ?? 0,
      icon: Activity,
      tone: 'text-cyan-400',
    },
    {
      label: 'Registered Students',
      value: data?.stats.registeredStudents ?? 0,
      icon: Users,
      tone: 'text-indigo-400',
    },
    {
      label: 'Revoked Records',
      value: data?.stats.revokedCertificates ?? 0,
      icon: ShieldAlert,
      tone: 'text-rose-400',
    },
  ];

  return (
    <section className="relative -mt-10 z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="glass-panel rounded-2xl p-4 sm:p-6 shadow-2xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Live Registry Telemetry
          </span>
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                data?.blockchain.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span className="text-slate-300">
              {data?.blockchain.connected
                ? `Ethereum RPC Connected (Block #${data.blockchain.blockNumber ?? 0})`
                : 'Awaiting Ethereum RPC Node'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {cards.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-xl border border-slate-800/80 bg-navy-900/70 px-4 py-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">{item.label}</span>
                  <Icon className={`h-4 w-4 ${item.tone}`} />
                </div>
                {loading ? (
                  <Skeleton className="mt-2.5 h-7 w-16" />
                ) : (
                  <p className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                    {item.value.toLocaleString()}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  FilePlus2,
  Search,
  ShieldAlert,
  Users,
  Activity,
  ExternalLink,
  Download,
  Ban,
} from 'lucide-react';
import { certificateService } from '../services/certificateService';
import { web3Service } from '../services/web3Service';
import { useWeb3 } from '../contexts/Web3Context';
import { useToast } from '../contexts/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { AdminAnalyticsResponse, CertificateRecord, StudentSummary } from '../types';
import { formatDate, formatDateTime, getEtherscanTxUrl, truncateMiddle } from '../utils/formatters';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { IssuanceAnalyticsChart } from '../components/charts/IssuanceAnalyticsChart';
import { RevokeCertificateModal } from '../components/certificates/RevokeCertificateModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CopyButton } from '../components/ui/CopyButton';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';

type AdminTab = 'certificates' | 'students' | 'transactions';

export const AdminDashboardPage: React.FC = () => {
  const { account, connect, hasProvider } = useWeb3();
  const { pushToast } = useToast();

  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [activeTab, setActiveTab] = useState<AdminTab>('certificates');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'REVOKED'>('ALL');
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [loadingTable, setLoadingTable] = useState(true);
  const [certToRevoke, setCertToRevoke] = useState<CertificateRecord | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const data = await certificateService.getAdminAnalytics();
      setAnalytics(data);
    } catch (error) {
      pushToast({
        title: 'Analytics load failed',
        description: error instanceof Error ? error.message : 'Unable to load dashboard stats',
        tone: 'error',
      });
    } finally {
      setLoadingAnalytics(false);
    }
  }, [pushToast]);

  const loadDirectoryData = useCallback(async () => {
    setLoadingTable(true);
    try {
      if (activeTab === 'students') {
        const res = await certificateService.listStudents(debouncedSearch);
        setStudents(res.students);
      } else {
        const res = await certificateService.listAdminCertificates({
          search: debouncedSearch,
          status: statusFilter,
          limit: 25,
        });
        setCertificates(res.certificates);
      }
    } catch (error) {
      pushToast({
        title: 'Registry query failed',
        description: error instanceof Error ? error.message : 'Unable to fetch records',
        tone: 'error',
      });
    } finally {
      setLoadingTable(false);
    }
  }, [activeTab, debouncedSearch, statusFilter, pushToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    loadDirectoryData();
  }, [loadDirectoryData]);

  const handleConfirmRevoke = async (
    certificateId: string,
    reason: string,
    useMetaMask: boolean,
  ) => {
    let txHash: string | undefined;
    if (useMetaMask) {
      const signer = account || (await connect());
      const tx = await web3Service.revokeCertificateWithMetaMask({
        account: signer,
        certificateId,
        reason,
        contractAddress: analytics?.blockchain.contractAddress,
      });
      txHash = tx.transactionHash;
    }

    await certificateService.revokeCertificate(certificateId, reason, txHash);
    pushToast({
      title: 'Certificate Revoked',
      description: `${certificateId} has been permanently revoked on Ethereum.`,
      tone: 'warning',
    });
    await Promise.all([loadAnalytics(), loadDirectoryData()]);
  };

  const kpis = [
    {
      label: 'Total Issued',
      value: analytics?.metrics.totalCertificates ?? 0,
      icon: Award,
      color: 'text-blue-400',
    },
    {
      label: 'Verifications Run',
      value: analytics?.metrics.totalVerifications ?? 0,
      icon: CheckCircle2,
      color: 'text-emerald-400',
    },
    {
      label: 'Active Certificates',
      value: analytics?.metrics.activeCertificates ?? 0,
      icon: Activity,
      color: 'text-cyan-400',
    },
    {
      label: 'Revoked Certificates',
      value: analytics?.metrics.revokedCertificates ?? 0,
      icon: ShieldAlert,
      color: 'text-rose-400',
    },
    {
      label: 'Registered Students',
      value: analytics?.metrics.registeredStudents ?? 0,
      icon: Users,
      color: 'text-indigo-400',
    },
  ];

  return (
    <DashboardLayout
      title="Registrar Control Center"
      subtitle="Issue blockchain credentials, monitor verification telemetry, and manage revocations."
      actions={
        <Link to="/admin/issue">
          <Button size="md" leftIcon={<FilePlus2 className="h-4 w-4" />}>
            Issue Certificate
          </Button>
        </Link>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{kpi.label}</span>
                <Icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
              {loadingAnalytics ? (
                <Skeleton className="mt-2.5 h-7 w-16" />
              ) : (
                <p className="mt-2 text-2xl font-bold text-white">{kpi.value.toLocaleString()}</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Analytics + Recent Blockchain Activity */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-white">Issuance & Verification Trends</h2>
          {loadingAnalytics || !analytics ? (
            <Skeleton className="h-48" />
          ) : (
            <IssuanceAnalyticsChart series={analytics.issuanceSeries} />
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent On-Chain Events</h2>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                analytics?.blockchain.connected ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              title={analytics?.blockchain.connected ? 'RPC Connected' : 'RPC Disconnected'}
            />
          </div>

          <div className="mt-4 space-y-2.5">
            {loadingAnalytics ? (
              <>
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </>
            ) : analytics && analytics.recentTransactions.length > 0 ? (
              analytics.recentTransactions.slice(0, 4).map((tx) => (
                <div
                  key={tx._id}
                  className="rounded-xl border border-slate-800 bg-navy-950/70 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={tx.type === 'ISSUE' ? 'emerald' : 'rose'}>{tx.type}</Badge>
                    <span className="font-mono text-[11px] text-slate-400">
                      Block #{tx.blockNumber}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono font-medium text-white">{tx.certificateId}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-mono">{truncateMiddle(tx.transactionHash, 8, 6)}</span>
                    <span>{formatDate(tx.createdAt)}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-xs text-slate-500">
                No blockchain transactions recorded yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Management Tabs & Search */}
      <div className="glass-card mt-6 rounded-2xl p-5">
        <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            {[
              { id: 'certificates' as const, label: 'Certificate Registry' },
              { id: 'students' as const, label: 'Students' },
              { id: 'transactions' as const, label: 'Blockchain Ledger' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-blue-600/20 text-cyan-300 border border-blue-500/30'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab !== 'transactions' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID, student, course..."
                  className="h-9 w-56 rounded-xl border border-slate-700 bg-navy-950 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              {activeTab === 'certificates' && (
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'REVOKED')}
                  className="h-9 rounded-xl border border-slate-700 bg-navy-950 px-3 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
                >
                  <option value="ALL">All Status</option>
                  <option value="ACTIVE">Active Only</option>
                  <option value="REVOKED">Revoked Only</option>
                </select>
              )}
            </div>
          )}
        </div>

        {/* Tab Contents */}
        <div className="mt-4 overflow-x-auto">
          {loadingTable ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : activeTab === 'certificates' ? (
            certificates.length === 0 ? (
              <EmptyState
                icon={<Award className="h-6 w-6" />}
                title="No certificates match your filter"
                description="Issue a new academic credential to anchor it on Ethereum and index it here."
                action={
                  <Link to="/admin/issue">
                    <Button size="sm">Issue First Certificate</Button>
                  </Link>
                }
              />
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-3 pr-4 font-semibold">Certificate ID</th>
                    <th className="py-3 pr-4 font-semibold">Student</th>
                    <th className="py-3 pr-4 font-semibold">Degree / Course</th>
                    <th className="py-3 pr-4 font-semibold">Issued</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 pr-4 font-semibold">Verifications</th>
                    <th className="py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {certificates.map((cert) => (
                    <tr key={cert._id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 pr-4 font-mono font-medium text-cyan-300">
                        <div className="flex items-center gap-1.5">
                          <Link to={`/verify/${cert.certificateId}`} className="hover:underline">
                            {cert.certificateId}
                          </Link>
                          <CopyButton value={cert.certificateId} />
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-white">{cert.studentFullName}</p>
                        <p className="font-mono text-[11px] text-slate-400">{cert.studentId}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-300">
                        <p>{cert.degreeCourse}</p>
                        <p className="text-[11px] text-slate-500">{cert.department}</p>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-300">{formatDate(cert.issueDate)}</td>
                      <td className="py-3.5 pr-4">
                        <Badge tone={cert.status === 'REVOKED' ? 'rose' : 'emerald'} dot>
                          {cert.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-300">{cert.verificationCount}</td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              certificateService.downloadCertificatePdf(cert.certificateId)
                            }
                            className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-cyan-500/50 hover:text-white"
                            title="Download PDF"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {cert.status === 'ACTIVE' && (
                            <button
                              type="button"
                              onClick={() => setCertToRevoke(cert)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                            >
                              <Ban className="h-3 w-3" />
                              <span>Revoke</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : activeTab === 'students' ? (
            students.length === 0 ? (
              <EmptyState
                icon={<Users className="h-6 w-6" />}
                title="No registered students found"
                description="Registered student accounts appear here with their linked credential counts."
              />
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-3 pr-4 font-semibold">Student</th>
                    <th className="py-3 pr-4 font-semibold">Student ID</th>
                    <th className="py-3 pr-4 font-semibold">Department</th>
                    <th className="py-3 pr-4 font-semibold">Active</th>
                    <th className="py-3 pr-4 font-semibold">Revoked</th>
                    <th className="py-3 font-semibold">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {students.map((st) => (
                    <tr key={st.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">{st.fullName}</p>
                        <p className="text-[11px] text-slate-400">{st.email}</p>
                      </td>
                      <td className="py-3 pr-4 font-mono text-cyan-300">{st.studentId || '—'}</td>
                      <td className="py-3 pr-4 text-slate-300">{st.department || '—'}</td>
                      <td className="py-3 pr-4 text-emerald-400 font-semibold">
                        {st.activeCertificates}
                      </td>
                      <td className="py-3 pr-4 text-rose-400 font-semibold">
                        {st.revokedCertificates}
                      </td>
                      <td className="py-3 text-slate-400">{formatDate(st.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 pr-4 font-semibold">Event</th>
                  <th className="py-3 pr-4 font-semibold">Certificate ID</th>
                  <th className="py-3 pr-4 font-semibold">Tx Hash</th>
                  <th className="py-3 pr-4 font-semibold">Block</th>
                  <th className="py-3 pr-4 font-semibold">Signer</th>
                  <th className="py-3 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(analytics?.recentTransactions || []).map((tx) => {
                  const explorer = getEtherscanTxUrl(tx.transactionHash, tx.chainId);
                  return (
                    <tr key={tx._id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4">
                        <Badge tone={tx.type === 'ISSUE' ? 'emerald' : 'rose'}>{tx.type}</Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-cyan-300">{tx.certificateId}</td>
                      <td className="py-3 pr-4 font-mono text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <span>{truncateMiddle(tx.transactionHash, 10, 8)}</span>
                          {explorer && (
                            <a
                              href={explorer}
                              target="_blank"
                              rel="noreferrer"
                              className="text-cyan-400"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-300">#{tx.blockNumber}</td>
                      <td className="py-3 pr-4 font-mono text-slate-400">
                        {truncateMiddle(tx.fromAddress, 8, 6)}
                      </td>
                      <td className="py-3 text-slate-400">{formatDateTime(tx.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <RevokeCertificateModal
        certificate={certToRevoke}
        onClose={() => setCertToRevoke(null)}
        onConfirmRevoke={handleConfirmRevoke}
        hasWallet={hasProvider}
      />
    </DashboardLayout>
  );
};

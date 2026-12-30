import React from 'react';

interface SeriesPoint {
  label: string;
  issued: number;
  verified: number;
}

export const IssuanceAnalyticsChart: React.FC<{ series: SeriesPoint[] }> = ({ series }) => {
  const maxVal = Math.max(4, ...series.flatMap((d) => [d.issued, d.verified]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>6-Month Credential Activity</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
            Issued
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" />
            Verifications
          </span>
        </div>
      </div>

      <div className="grid h-44 grid-cols-6 items-end gap-3 rounded-xl border border-slate-800/80 bg-navy-950/60 p-4">
        {series.map((point) => {
          const issuedPct = Math.round((point.issued / maxVal) * 100);
          const verifiedPct = Math.round((point.verified / maxVal) * 100);
          return (
            <div key={point.label} className="flex h-full flex-col items-center justify-end gap-2">
              <div className="flex h-full w-full items-end justify-center gap-1.5">
                <div
                  title={`${point.issued} issued`}
                  style={{ height: `${Math.max(6, issuedPct)}%` }}
                  className="w-3.5 rounded-t-md bg-gradient-to-t from-blue-600 to-blue-400 transition-all duration-300"
                />
                <div
                  title={`${point.verified} verifications`}
                  style={{ height: `${Math.max(6, verifiedPct)}%` }}
                  className="w-3.5 rounded-t-md bg-gradient-to-t from-cyan-600 to-cyan-300 transition-all duration-300"
                />
              </div>
              <span className="text-[10px] font-medium text-slate-400">{point.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

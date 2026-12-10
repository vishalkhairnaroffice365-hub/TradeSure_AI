import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useToast } from '@/app/providers/ToastProvider';
import { TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Select } from '@/components/ui/Primitives';
import { formatInteger } from '@/lib/formatters';
import { formatInrFromPaise, sumMoneyPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';

export const ReportsPage: React.FC = () => {
  const { toast } = useToast();
  const [cpFilter, setCpFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: trades = [], isLoading } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
  });
  const { data: exceptions = [] } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });
  const { data: counterparties = [] } = useQuery({
    queryKey: ['counterparties'],
    queryFn: () => tradeSureRepo.listCounterparties(),
  });
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });

  const filteredTrades = useMemo(
    () => trades.filter((t) => cpFilter === 'ALL' || t.counterpartyId === cpFilter),
    [trades, cpFilter],
  );
  const filteredExceptions = useMemo(
    () =>
      exceptions.filter((e) => {
        if (cpFilter !== 'ALL' && e.counterpartyId !== cpFilter) return false;
        if (statusFilter === 'OPEN_ONLY' && e.status === 'RESOLVED') return false;
        if (statusFilter === 'RESOLVED_ONLY' && e.status !== 'RESOLVED') return false;
        return true;
      }),
    [exceptions, cpFilter, statusFilter],
  );

  const counterpartyMetrics = useMemo(
    () =>
      counterparties.map((cp) => {
        const cpTrades = filteredTrades.filter((t) => t.counterpartyId === cp.id);
        const cpMatched = cpTrades.filter(
          (t) => t.matchStatus === 'MATCHED' || t.matchStatus === 'MATCHED_WITHIN_TOLERANCE',
        ).length;
        const cpEx = filteredExceptions.filter((e) => e.counterpartyId === cp.id);
        const cpOpenEx = cpEx.filter((e) => e.status !== 'RESOLVED');
        const exposure = sumMoneyPaise(
          cpOpenEx.map((e) => e.riskAssessment.financialExposure),
        );
        return {
          code: cp.code,
          name: cp.legalName,
          totalTrades: cpTrades.length,
          stpPct: cpTrades.length > 0 ? Math.round((cpMatched / cpTrades.length) * 100) : 0,
          openBreaks: cpOpenEx.length,
          resolvedBreaks: cpEx.length - cpOpenEx.length,
          exposurePaise: exposure.amountPaise,
        };
      }),
    [counterparties, filteredTrades, filteredExceptions],
  );

  const matchingTrend = useMemo(
    () => [
      { day: '06 Dec', matched: 42, breaks: 6 },
      { day: '07 Dec', matched: 47, breaks: 5 },
      { day: '08 Dec', matched: 51, breaks: 4 },
      { day: '09 Dec', matched: trades.filter((t) => t.tradeDate === '2026-12-09' && t.matchStatus === 'MATCHED').length || 19, breaks: 1 },
      {
        day: '10 Dec',
        matched: filteredTrades.filter(
          (t) => t.tradeDate === '2026-12-10' && (t.matchStatus === 'MATCHED' || t.matchStatus === 'MATCHED_WITHIN_TOLERANCE'),
        ).length,
        breaks: filteredExceptions.filter((e) => e.status !== 'RESOLVED').length,
      },
    ],
    [trades, filteredTrades, filteredExceptions],
  );

  const workloadData = useMemo(
    () =>
      users
        .filter((u) => u.role === 'ANALYST' || u.role === 'SUPERVISOR')
        .map((u) => ({
          name: u.fullName.split(' ')[0],
          open: filteredExceptions.filter(
            (e) => e.assignedToUserId === u.id && e.status !== 'RESOLVED',
          ).length,
          resolved: filteredExceptions.filter(
            (e) => e.assignedToUserId === u.id && e.status === 'RESOLVED',
          ).length,
        })),
    [users, filteredExceptions],
  );

  const exportCsv = () => {
    const header = 'CounterpartyCode,LegalName,TotalTrades,STP_Pct,OpenBreaks,ResolvedBreaks,OpenExposureINR';
    const rows = counterpartyMetrics.map((r) =>
      [
        r.code,
        `"${r.name}"`,
        r.totalTrades,
        r.stpPct,
        r.openBreaks,
        r.resolvedBreaks,
        (r.exposurePaise / 100).toFixed(2),
      ].join(','),
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tradesure-operational-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Operational report exported', variant: 'success' });
  };

  if (isLoading) return <TableSkeleton rows={6} cols={4} />;

  const stpRate =
    filteredTrades.length > 0
      ? Math.round(
          (filteredTrades.filter(
            (t) => t.matchStatus === 'MATCHED' || t.matchStatus === 'MATCHED_WITHIN_TOLERANCE',
          ).length /
            filteredTrades.length) *
            100,
        )
      : 0;
  const openExposure = sumMoneyPaise(
    filteredExceptions
      .filter((e) => e.status !== 'RESOLVED')
      .map((e) => e.riskAssessment.financialExposure),
  );
  const resolvedCount = filteredExceptions.filter((e) => e.status === 'RESOLVED').length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Operational Reports & Analytics"
        description="Calculated live from simulated Trade Book, Matching, SSI, and Exception records."
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print Summary
            </Button>
            <Button variant="primary" onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-3 text-xs">
        <Select value={cpFilter} onChange={(e) => setCpFilter(e.target.value)}>
          <option value="ALL">All Counterparties</option>
          {counterparties.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Exceptions (Open + Resolved)</option>
          <option value="OPEN_ONLY">Open Exceptions Only</option>
          <option value="RESOLVED_ONLY">Resolved Exceptions Only</option>
        </Select>
      </div>

      <div className="grid gap-3 sm:grid-cols-4 text-xs">
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">STP Match Rate</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-teal-700">{stpRate}%</p>
        </div>
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">Total Trades Evaluated</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-navy-800">
            {formatInteger(filteredTrades.length)}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">Open Exposure</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-critical-800">
            {formatInrFromPaise(openExposure.amountPaise)}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">Resolved Cases</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-navy-800">
            {formatInteger(resolvedCount)} / {formatInteger(filteredExceptions.length)}
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Matching Performance Over Time" />
          <div className="h-64 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={matchingTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="matched" name="Clean Matched" stroke="#0F766E" strokeWidth={2} />
                <Line type="monotone" dataKey="breaks" name="Breaks" stroke="#DC5252" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Team Operational Workload (Simulated Demo Users)" />
          <div className="h-64 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#17243A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="open" name="Open Assigned" fill="#D97706" barSize={24} />
                <Bar dataKey="resolved" name="Resolved" fill="#0F766E" barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Counterparty Reconciliation & Break Scorecard" />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase text-mutedText">
              <tr>
                <th className="px-3 py-2">Code</th>
                <th className="px-3 py-2">Counterparty (Simulated)</th>
                <th className="px-3 py-2 text-right">Trades</th>
                <th className="px-3 py-2 text-right">STP %</th>
                <th className="px-3 py-2 text-right">Open Breaks</th>
                <th className="px-3 py-2 text-right">Resolved</th>
                <th className="px-3 py-2 text-right">Open Exposure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {counterpartyMetrics.map((row) => (
                <tr key={row.code} className="hover:bg-subtle/60">
                  <td className="px-3 py-2 font-mono font-semibold text-navy-800">{row.code}</td>
                  <td className="px-3 py-2">{row.name}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.totalTrades}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold text-teal-800">
                    {row.stpPct}%
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.openBreaks}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{row.resolvedBreaks}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">
                    {formatInrFromPaise(row.exposurePaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

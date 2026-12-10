import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileUp,
  Play,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TableSkeleton } from '@/components/feedback/StatePanels';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDateTimeIst, formatHoursRemaining, formatInteger } from '@/lib/formatters';
import { formatInrFromPaise, sumMoneyPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';

const PIE_COLORS = ['#0F766E', '#D97706', '#DC5252', '#64748B'];

export const DashboardPage: React.FC = () => {
  const { user, can } = useAuth();
  const navigate = useNavigate();

  const { data: trades = [], isLoading: loadingTrades } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
  });
  const { data: exceptions = [], isLoading: loadingExceptions } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });
  const { data: documents = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: () => tradeSureRepo.listDocuments(),
  });
  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => tradeSureRepo.listApprovals(),
  });
  const { data: auditEvents = [] } = useQuery({
    queryKey: ['auditEvents'],
    queryFn: () => tradeSureRepo.listAuditEvents(),
  });
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => tradeSureRepo.getSettings(),
  });

  const metrics = useMemo(() => {
    const totalTrades = trades.length;
    const matchedTrades = trades.filter(
      (t) => t.matchStatus === 'MATCHED' || t.matchStatus === 'MATCHED_WITHIN_TOLERANCE',
    ).length;
    const unmatchedTrades = trades.filter(
      (t) =>
        t.matchStatus === 'MISMATCHED' ||
        t.matchStatus === 'AMBIGUOUS' ||
        t.matchStatus === 'UNMATCHED_NO_DOC' ||
        t.matchStatus === 'UNMATCHED_NO_OMS',
    ).length;
    const settlementReady = trades.filter((t) => t.settlementStatus === 'SETTLEMENT_READY').length;
    const openExceptions = exceptions.filter((e) => e.status !== 'RESOLVED');
    const criticalExceptions = openExceptions.filter(
      (e) => e.riskAssessment.priorityLevel === 'CRITICAL',
    ).length;
    const pendingApprovals = approvals.filter((a) => a.status === 'PENDING').length;
    const totalExposure = sumMoneyPaise(
      openExceptions.map((e) => e.riskAssessment.financialExposure),
    );
    const assignedToMe = openExceptions.filter((e) => e.assignedToUserId === user?.id);

    return {
      totalTrades,
      matchedTrades,
      unmatchedTrades,
      settlementReady,
      openExceptions,
      criticalExceptions,
      pendingApprovals,
      totalExposure,
      assignedToMe,
    };
  }, [trades, exceptions, approvals, user?.id]);

  const exceptionDistData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ex of metrics.openExceptions) {
      const label = ex.exceptionType.replace(/_/g, ' ');
      counts[label] = (counts[label] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [metrics.openExceptions]);

  const settlementDistData = useMemo(
    () => [
      {
        name: 'Settlement Ready',
        value: trades.filter((t) => t.settlementStatus === 'SETTLEMENT_READY').length,
      },
      {
        name: 'Pending',
        value: trades.filter((t) => t.settlementStatus === 'PENDING').length,
      },
      {
        name: 'Blocked / SSI Break',
        value: trades.filter(
          (t) => t.settlementStatus === 'SSI_MISMATCH' || t.settlementStatus === 'BLOCKED_EXCEPTION',
        ).length,
      },
      {
        name: 'Hold / Missing',
        value: trades.filter(
          (t) => t.settlementStatus === 'HOLD' || t.settlementStatus === 'MISSING_SSI',
        ).length,
      },
    ],
    [trades],
  );

  if (loadingTrades || loadingExceptions) {
    return (
      <div className="space-y-4">
        <PageHeader title="Operations Overview" description="Loading simulated post-trade telemetry..." />
        <TableSkeleton rows={6} cols={5} />
      </div>
    );
  }

  const currencyMode = settings?.currencyDisplay ?? 'INR_SYMBOL';
  const upcomingDeadlines = metrics.openExceptions
    .slice()
    .sort((a, b) => a.riskAssessment.hoursToSettlementCutoff - b.riskAssessment.hoursToSettlementCutoff)
    .slice(0, 5);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Operations Overview"
        description={`Role View: ${user?.title} • Indian Cash-Equity (NSE/BSE • T+1 Cutoff 16:30 IST)`}
        actions={
          <>
            {can('document:upload') && (
              <Button variant="outline" onClick={() => navigate('/documents')}>
                <FileUp className="h-3.5 w-3.5" /> Upload Confirmation
              </Button>
            )}
            {can('matching:run') && (
              <Button variant="primary" onClick={() => navigate('/matching')}>
                <Play className="h-3.5 w-3.5" /> Run Trade Matching
              </Button>
            )}
            {user?.role === 'SUPERVISOR' && (
              <Button variant="secondary" onClick={() => navigate('/approvals')}>
                Review Approvals ({metrics.pendingApprovals})
              </Button>
            )}
          </>
        }
      />

      {/* 8 Compact Clickable KPI Cards derived from real mock calculations */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => navigate('/trades')}
          className="rounded-md border border-border bg-surface p-3.5 text-left transition-colors hover:border-teal-700"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mutedText">
            Total OMS Trades
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xl font-semibold tabular-nums text-navy-800">
              {formatInteger(metrics.totalTrades)}
            </span>
            <span className="text-[11px] font-medium text-teal-800 tabular-nums">
              {metrics.matchedTrades} Matched
            </span>
          </div>
          <p className="mt-1 text-[11px] text-mutedText tabular-nums">
            {metrics.unmatchedTrades} unmatched / breaks
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/settlement')}
          className="rounded-md border border-border bg-surface p-3.5 text-left transition-colors hover:border-teal-700"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mutedText">
            Settlement Ready (3-Way)
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xl font-semibold tabular-nums text-teal-700">
              {formatInteger(metrics.settlementReady)}
            </span>
            <CheckCircle2 className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-1 text-[11px] text-mutedText tabular-nums">
            {metrics.totalTrades > 0
              ? `${Math.round((metrics.settlementReady / metrics.totalTrades) * 100)}% of book validated`
              : '0%'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/exceptions')}
          className="rounded-md border border-border bg-surface p-3.5 text-left transition-colors hover:border-critical"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mutedText">
            Open Exceptions & Exposure
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xl font-semibold tabular-nums text-critical-800">
              {formatInteger(metrics.openExceptions.length)}
            </span>
            <span className="text-[11px] font-semibold text-critical-800 tabular-nums">
              {metrics.criticalExceptions} Critical
            </span>
          </div>
          <p className="mt-1 text-[11px] font-medium text-navy-800 tabular-nums">
            {formatInrFromPaise(metrics.totalExposure.amountPaise, currencyMode)} at risk
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            navigate(user?.role === 'ANALYST' ? '/exceptions/assigned' : '/approvals')
          }
          className="rounded-md border border-border bg-surface p-3.5 text-left transition-colors hover:border-warning"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mutedText">
            {user?.role === 'ANALYST' ? 'My Assigned Cases' : 'Pending Approvals'}
          </p>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-xl font-semibold tabular-nums text-navy-800">
              {user?.role === 'ANALYST'
                ? formatInteger(metrics.assignedToMe.length)
                : formatInteger(metrics.pendingApprovals)}
            </span>
            <Clock className="h-4 w-4 text-warning" />
          </div>
          <p className="mt-1 text-[11px] text-mutedText">
            {user?.role === 'ANALYST'
              ? `${metrics.pendingApprovals} team approvals queued`
              : 'Maker-Checker human sign-off required'}
          </p>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Open Exceptions by Discrepancy Category"
            subtitle="Click Reports for historical aging & counterparty analytics"
            actions={
              <Button size="sm" variant="ghost" onClick={() => navigate('/reports')}>
                Full Reports <ArrowRight className="h-3 w-3" />
              </Button>
            }
          />
          <div className="h-60 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={exceptionDistData} layout="vertical" margin={{ left: 24, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={135}
                  tick={{ fontSize: 11, fill: '#17243A' }}
                />
                <Tooltip />
                <Bar dataKey="count" fill="#0F766E" radius={[0, 3, 3, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Three-Way Settlement Readiness"
            subtitle="OMS ↔ Broker Confirmation ↔ Approved SSI"
            actions={
              <Button size="sm" variant="ghost" onClick={() => navigate('/settlement')}>
                Inspect SSI <ArrowRight className="h-3 w-3" />
              </Button>
            }
          />
          <div className="h-60 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={settlementDistData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {settlementDistData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Operational Lists Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Upcoming T+1 Settlement Deadlines & Priority Breaks"
            subtitle="Ordered by cutoff urgency and simulated risk score"
            actions={
              <Button size="sm" variant="outline" onClick={() => navigate('/exceptions')}>
                View All ({metrics.openExceptions.length})
              </Button>
            }
          />
          <div className="divide-y divide-border">
            {upcomingDeadlines.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => navigate(`/exceptions/${ex.id}`)}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs hover:bg-subtle"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-navy-800">{ex.id}</span>
                    <StatusBadge status={ex.riskAssessment.priorityLevel} />
                    <StatusBadge status={ex.status} />
                  </div>
                  <p className="mt-1 truncate text-mutedText">{ex.summary}</p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="font-semibold text-navy-800">
                    {formatInrFromPaise(ex.riskAssessment.financialExposure.amountPaise, currencyMode)}
                  </p>
                  <p
                    className={`text-[11px] font-medium ${
                      ex.riskAssessment.isOverdue ? 'text-critical-800' : 'text-warning-800'
                    }`}
                  >
                    {formatHoursRemaining(ex.riskAssessment.hoursToSettlementCutoff)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader
              title="Recent Document Uploads"
              actions={
                <Button size="sm" variant="ghost" onClick={() => navigate('/documents')}>
                  Document Center
                </Button>
              }
            />
            <div className="divide-y divide-border text-xs">
              {documents.slice(0, 4).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => navigate(`/extraction-review/${doc.id}`)}
                  className="flex w-full items-center justify-between gap-2 px-4 py-2 text-left hover:bg-subtle"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-navy-800">{doc.fileName}</p>
                    <p className="text-[11px] text-mutedText">
                      {doc.format} • v{doc.versionNumber} • {doc.linkedTradeId ?? 'Unlinked'}
                    </p>
                  </div>
                  <StatusBadge status={doc.processingStatus} />
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recent Audit Activity"
              actions={
                <Button size="sm" variant="ghost" onClick={() => navigate('/audit')}>
                  Full Log
                </Button>
              }
            />
            <div className="divide-y divide-border text-xs">
              {auditEvents.slice(0, 4).map((ev) => (
                <div key={ev.id} className="px-4 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-navy-800">{ev.actorDisplayName}</span>
                    <span className="text-[10px] text-mutedText">
                      {formatDateTimeIst(ev.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-mutedText">{ev.summary}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Role-specific quick notice for Auditor / Admin */}
      {user?.role === 'AUDITOR' && (
        <div className="flex items-center gap-2 rounded-md border border-info/30 bg-info-50 px-4 py-2.5 text-xs text-info-800">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            Auditor Read-Only Mode active: all mutation, approval, and configuration controls are disabled.
          </span>
        </div>
      )}
      {metrics.criticalExceptions > 0 && user?.role === 'SUPERVISOR' && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-critical/30 bg-critical-50 px-4 py-2.5 text-xs text-critical-800">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>
              {metrics.criticalExceptions} critical exception(s) and {metrics.pendingApprovals}{' '}
              Maker-Checker approval(s) require Supervisor attention before T+1 cutoff.
            </span>
          </div>
          <Button size="sm" variant="danger" onClick={() => navigate('/approvals')}>
            <AlertTriangle className="h-3.5 w-3.5" /> Open Approval Queue
          </Button>
        </div>
      )}
    </div>
  );
};

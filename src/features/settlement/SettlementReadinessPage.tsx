import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, Select } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDate, formatDateTimeIst } from '@/lib/formatters';
import { tradeSureRepo } from '@/services/repositories';

export const SettlementReadinessPage: React.FC = () => {
  const { can } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedTradeId, setSelectedTradeId] = useState<string>('TRD-2026-0108');

  const { data: results = [], isLoading, error, refetch } = useQuery({
    queryKey: ['settlement'],
    queryFn: () => tradeSureRepo.listSettlementReadiness(),
  });
  const { data: trades = [] } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
  });
  const { data: counterparties = [] } = useQuery({
    queryKey: ['counterparties'],
    queryFn: () => tradeSureRepo.listCounterparties(),
  });
  const { data: ssis = [] } = useQuery({
    queryKey: ['ssis'],
    queryFn: () => tradeSureRepo.listSsis(),
  });
  const { data: documents = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: () => tradeSureRepo.listDocuments(),
  });

  const selectedDoc = documents.find((d) => d.linkedTradeId === selectedTradeId);
  const { data: docFields = [] } = useQuery({
    queryKey: ['extractedFields', selectedDoc?.id],
    queryFn: () => tradeSureRepo.getExtractedFields(selectedDoc!.id),
    enabled: Boolean(selectedDoc?.id),
  });

  const revalidate = useMutation({
    mutationFn: (tradeId: string) => tradeSureRepo.validateTradeSettlement(tradeId),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['settlement'] });
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({
        title: `SSI Checked: ${res.tradeId}`,
        description: `Status: ${res.threeWayStatus.replace(/_/g, ' ')}`,
        variant: res.threeWayStatus === 'SETTLEMENT_READY' ? 'success' : 'info',
      });
    },
  });

  const tradeMap = useMemo(() => Object.fromEntries(trades.map((t) => [t.id, t])), [trades]);
  const cpMap = useMemo(
    () => Object.fromEntries(counterparties.map((c) => [c.id, c])),
    [counterparties],
  );
  const ssiMap = useMemo(() => Object.fromEntries(ssis.map((s) => [s.id, s])), [ssis]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((r) => {
      if (statusFilter !== 'ALL' && r.threeWayStatus !== statusFilter) return false;
      if (!q) return true;
      const t = tradeMap[r.tradeId];
      return (
        r.tradeId.toLowerCase().includes(q) ||
        (t?.symbol ?? '').toLowerCase().includes(q) ||
        (cpMap[t?.counterpartyId ?? '']?.code ?? '').toLowerCase().includes(q)
      );
    });
  }, [results, statusFilter, search, tradeMap, cpMap]);

  const activeResult = results.find((r) => r.tradeId === selectedTradeId) ?? filtered[0];
  const activeTrade = activeResult ? tradeMap[activeResult.tradeId] : undefined;
  const activeSsi = activeResult?.approvedSsiId ? ssiMap[activeResult.approvedSsiId] : undefined;

  const counts = useMemo(
    () => ({
      ready: results.filter((r) => r.threeWayStatus === 'SETTLEMENT_READY').length,
      ssiBreak: results.filter((r) => r.threeWayStatus === 'SSI_MISMATCH').length,
      blocked: results.filter((r) => r.threeWayStatus === 'BLOCKED_EXCEPTION').length,
      pending: results.filter(
        (r) => r.threeWayStatus === 'PENDING_REVIEW' || r.threeWayStatus === 'MISSING_APPROVED_SSI',
      ).length,
    }),
    [results],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Three-Way Settlement Readiness"
        description="Validates Internal OMS Record ↔ Broker Confirmation ↔ Approved Standing Settlement Instructions (SSI). Does not execute live settlement."
        actions={
          <Button variant="outline" onClick={() => navigate('/counterparties?tab=ssi')}>
            View Approved SSI Master
          </Button>
        }
      />

      {/* Readiness Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-4 text-xs">
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">Ready for Settlement</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-teal-700">{counts.ready}</p>
        </div>
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">SSI Mismatches</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-critical-800">
            {counts.ssiBreak}
          </p>
        </div>
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">Blocked by Breaks</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-warning-800">{counts.blocked}</p>
        </div>
        <div className="rounded-md border border-border bg-surface p-3">
          <p className="text-[10px] font-semibold uppercase text-mutedText">Pending / Missing</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-navy-800">{counts.pending}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Queue */}
        <Card className="lg:col-span-6">
          <CardHeader
            title={`Validated Trades (${filtered.length})`}
            actions={
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-mutedText" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Trade / Symbol..."
                    className="w-36 pl-7"
                  />
                </div>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">All Statuses</option>
                  <option value="SETTLEMENT_READY">Ready</option>
                  <option value="SSI_MISMATCH">SSI Mismatch</option>
                  <option value="BLOCKED_EXCEPTION">Blocked</option>
                  <option value="PENDING_REVIEW">Pending</option>
                </Select>
              </div>
            }
          />
          {error ? (
            <div className="p-3">
              <ErrorBanner message="Failed to load settlement readiness." onRetry={() => refetch()} />
            </div>
          ) : isLoading ? (
            <div className="p-3">
              <TableSkeleton rows={6} cols={4} />
            </div>
          ) : (
            <div className="max-h-[460px] divide-y divide-border overflow-y-auto text-xs">
              {filtered.map((res) => {
                const t = tradeMap[res.tradeId];
                const isSelected = res.tradeId === activeResult?.tradeId;
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setSelectedTradeId(res.tradeId)}
                    className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-subtle ${
                      isSelected ? 'bg-teal-50/40' : ''
                    }`}
                  >
                    <div>
                      <p className="font-mono font-semibold text-navy-800">
                        {res.tradeId} • {t?.symbol ?? '—'}
                      </p>
                      <p className="text-[11px] text-mutedText">
                        {cpMap[t?.counterpartyId ?? '']?.code ?? '—'} • Settle{' '}
                        {t ? formatDate(t.settlementDate) : '—'}
                      </p>
                    </div>
                    <StatusBadge status={res.threeWayStatus} />
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Right Three-Way Matrix */}
        <Card className="lg:col-span-6">
          <CardHeader
            title={
              activeResult
                ? `Three-Way Verification — ${activeResult.tradeId}`
                : 'Select a Trade'
            }
            actions={
              activeResult &&
              can('settlement:validate') && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => revalidate.mutate(activeResult.tradeId)}
                  disabled={revalidate.isPending}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Re-Validate
                </Button>
              )
            }
          />
          {activeResult && activeTrade ? (
            <div className="space-y-4 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={activeResult.threeWayStatus} />
                <span className="text-[11px] text-mutedText">
                  Checked: {formatDateTimeIst(activeResult.checkedAt)}
                </span>
              </div>

              <div className="overflow-x-auto rounded border border-border">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-border bg-subtle text-[10px] font-semibold uppercase text-mutedText">
                    <tr>
                      <th className="px-3 py-2">Attribute</th>
                      <th className="px-3 py-2">1. Internal OMS</th>
                      <th className="px-3 py-2">2. Broker Doc</th>
                      <th className="px-3 py-2">3. Approved SSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono text-[11px]">
                    <tr>
                      <td className="px-3 py-2 font-sans font-semibold">Depository / DP ID</td>
                      <td className="px-3 py-2">{activeSsi?.dpIdMasked ?? activeTrade.internalSsiId}</td>
                      <td
                        className={`px-3 py-2 ${
                          activeResult.mismatchedAttributes.includes('Depository Participant (DP ID)')
                            ? 'bg-critical-50 font-semibold text-critical-800'
                            : ''
                        }`}
                      >
                        {docFields.find((f) => f.fieldKey === 'dpId')?.extractedValue ?? 'Missing'}
                      </td>
                      <td className="px-3 py-2 font-semibold text-teal-800">
                        {activeSsi?.dpIdMasked ?? '—'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-sans font-semibold">Client Account (Masked)</td>
                      <td className="px-3 py-2">{activeSsi?.clientIdMasked ?? '—'}</td>
                      <td
                        className={`px-3 py-2 ${
                          activeResult.mismatchedAttributes.includes('Beneficiary Client Account')
                            ? 'bg-critical-50 font-semibold text-critical-800'
                            : ''
                        }`}
                      >
                        {docFields.find((f) => f.fieldKey === 'clientId')?.extractedValue ?? 'Missing'}
                      </td>
                      <td className="px-3 py-2 font-semibold text-teal-800">
                        {activeSsi?.clientIdMasked ?? '—'}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-sans font-semibold">Currency / Mode</td>
                      <td className="px-3 py-2">INR / DVP</td>
                      <td className="px-3 py-2">INR / DVP</td>
                      <td className="px-3 py-2">{activeSsi?.currency ?? 'INR'} / DVP</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-sans font-semibold">Custodian BIC</td>
                      <td className="px-3 py-2">{activeSsi?.custodianBic ?? '—'}</td>
                      <td className="px-3 py-2">{activeSsi?.custodianBic ?? '—'}</td>
                      <td className="px-3 py-2">{activeSsi?.custodianBic ?? '—'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {activeResult.reasons.length > 0 ? (
                <div className="rounded border border-critical/30 bg-critical-50 p-3 text-critical-800">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" /> Blocking Reasons
                  </p>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5">
                    {activeResult.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded border border-teal-700/30 bg-teal-50 p-3 text-teal-800">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>
                    All three legs (Internal OMS, Broker Confirmation, Approved SSI) align cleanly
                    for T+1 settlement readiness.
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/trades/${activeTrade.id}`)}
                >
                  Open Trade Details
                </Button>
              </div>
            </div>
          ) : (
            <p className="p-6 text-xs text-mutedText">Select a trade on the left to inspect SSI readiness.</p>
          )}
        </Card>
      </div>
    </div>
  );
};

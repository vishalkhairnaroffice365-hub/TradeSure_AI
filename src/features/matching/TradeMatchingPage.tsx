import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftRight, CheckCircle2, Play, Scale, Search } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, Select } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { TradeComparisonView } from '@/features/matching/TradeComparisonView';
import { formatDateTimeIst } from '@/lib/formatters';
import { formatInrFromPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';
import type { MatchingOutcome } from '@/types/domain';

export const TradeMatchingPage: React.FC = () => {
  const { can } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedBatchId, setSelectedBatchId] = useState('BAT-20261210-A');
  const [selectedRunId, setSelectedRunId] = useState('RUN-20261210-001');
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | MatchingOutcome>('ALL');
  const [search, setSearch] = useState('');
  const [selectedTradeIdForCompare, setSelectedTradeIdForCompare] = useState<string>('TRD-2026-0104');

  const { data: batches = [] } = useQuery({
    queryKey: ['batches'],
    queryFn: () => tradeSureRepo.listTradeBatches(),
  });
  const { data: documents = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: () => tradeSureRepo.listDocuments(),
  });
  const { data: runs = [], isLoading: loadingRuns } = useQuery({
    queryKey: ['matchingRuns'],
    queryFn: () => tradeSureRepo.listMatchingRuns(),
  });
  const { data: results = [], isLoading: loadingResults } = useQuery({
    queryKey: ['matchingResults', selectedRunId],
    queryFn: () => tradeSureRepo.getMatchingResults(selectedRunId),
    enabled: Boolean(selectedRunId),
  });
  const { data: trades = [] } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
  });
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => tradeSureRepo.getSettings(),
  });

  const verifiedDocs = useMemo(
    () =>
      documents.filter(
        (d) =>
          d.processingStatus === 'EXTRACTED_VERIFIED' ||
          d.processingStatus === 'NEEDS_MANUAL_REVIEW' ||
          d.processingStatus === 'DUPLICATE_SUSPECTED',
      ),
    [documents],
  );

  const runMatching = useMutation({
    mutationFn: () =>
      tradeSureRepo.runDeterministicMatching(
        selectedBatchId,
        verifiedDocs.map((d) => d.id),
      ),
    onSuccess: (run) => {
      setSelectedRunId(run.id);
      queryClient.invalidateQueries({ queryKey: ['matchingRuns'] });
      queryClient.invalidateQueries({ queryKey: ['matchingResults'] });
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      queryClient.invalidateQueries({ queryKey: ['settlement'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({
        title: `Deterministic Matching Complete (${run.batchCode})`,
        description: `${run.matchedCount} matched, ${run.mismatchedCount} mismatched, ${run.unmatchedCount} missing.`,
        variant: run.mismatchedCount > 0 ? 'info' : 'success',
      });
    },
  });

  const bindCandidate = useMutation({
    mutationFn: ({ resultId, tradeId }: { resultId: string; tradeId: string }) =>
      tradeSureRepo.selectAmbiguousCandidate(resultId, tradeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['matchingResults'] });
      queryClient.invalidateQueries({ queryKey: ['trades'] });
      toast({ title: 'Ambiguous match resolved by analyst', variant: 'success' });
    },
  });

  const tradeMap = useMemo(() => Object.fromEntries(trades.map((t) => [t.id, t])), [trades]);

  const filteredResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    return results.filter((r) => {
      if (outcomeFilter !== 'ALL' && r.outcome !== outcomeFilter) return false;
      if (!q) return true;
      const t = r.tradeId ? tradeMap[r.tradeId] : undefined;
      return (
        (r.tradeId ?? '').toLowerCase().includes(q) ||
        (r.documentId ?? '').toLowerCase().includes(q) ||
        (t?.symbol ?? '').toLowerCase().includes(q)
      );
    });
  }, [results, outcomeFilter, search, tradeMap]);

  const activeComparison = results.find((r) => r.tradeId === selectedTradeIdForCompare);
  const activeTrade = tradeMap[selectedTradeIdForCompare];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Trade Matching & Comparison"
        description="Deterministic rule-based comparison between Internal OMS Batches and Verified Broker Confirmations."
      />

      {/* Matching Control Deck (Screen 9) */}
      <Card>
        <CardHeader
          title="Execute Deterministic Matching Run"
          subtitle="Clean matched trades proceed directly to Settlement Readiness without entering the exception queue."
        />
        <div className="grid gap-4 p-4 md:grid-cols-12 items-end text-xs">
          <div className="md:col-span-4">
            <label className="mb-1 block font-medium text-navy-800">Internal OMS Batch</label>
            <Select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="w-full"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchCode} ({b.tradeCount} trades • {b.tradeDate})
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-4">
            <p className="mb-1 font-medium text-navy-800">Active Matching Tolerances</p>
            <div className="rounded border border-border bg-subtle px-3 py-1.5 font-mono text-[11px] text-navy-800">
              Price: ±{formatInrFromPaise(settings?.matchingTolerances.priceTolerancePaise ?? 5)} •
              Qty: ±{settings?.matchingTolerances.quantityToleranceShares ?? 0} • Date: ±
              {settings?.matchingTolerances.settlementDateToleranceDays ?? 0}d
            </div>
          </div>
          <div className="md:col-span-4 flex flex-wrap items-center justify-end gap-2">
            <span className="text-[11px] text-mutedText">
              Pool: {verifiedDocs.length} confirmation docs
            </span>
            {can('matching:run') && (
              <Button
                variant="primary"
                onClick={() => runMatching.mutate()}
                disabled={runMatching.isPending}
              >
                <Play className="h-3.5 w-3.5" />
                {runMatching.isPending ? 'Running Rules...' : 'Run Deterministic Match'}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Previous Runs Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-navy-800">Matching Runs:</span>
        {loadingRuns ? (
          <span className="text-xs text-mutedText">Loading runs...</span>
        ) : (
          runs.slice(0, 5).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRunId(r.id)}
              className={`rounded border px-2.5 py-1 text-xs transition-colors ${
                r.id === selectedRunId
                  ? 'border-teal-700 bg-teal-50 font-semibold text-teal-800'
                  : 'border-border bg-surface text-navy-800 hover:bg-subtle'
              }`}
            >
              {r.batchCode} • {formatDateTimeIst(r.executedAt)} ({r.matchedCount}/{r.totalEvaluated}{' '}
              clean)
            </button>
          ))
        )}
      </div>

      {/* Matching Results (Screen 10) */}
      <Card>
        <CardHeader
          title={`Matching Results (${filteredResults.length})`}
          subtitle="Select any row to inspect side-by-side Trade Comparison below."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-mutedText" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter Trade / Doc / Symbol"
                  className="w-48 pl-8"
                />
              </div>
              <Select
                value={outcomeFilter}
                onChange={(e) => setOutcomeFilter(e.target.value as 'ALL' | MatchingOutcome)}
              >
                <option value="ALL">All Outcomes</option>
                <option value="FIELD_MISMATCH">Field Mismatches</option>
                <option value="AMBIGUOUS_CANDIDATES">Ambiguous Candidates</option>
                <option value="MISSING_CONFIRMATION">Missing Confirmation</option>
                <option value="DUPLICATE_CONFIRMATION">Duplicate Confirmation</option>
                <option value="CLEAN_MATCH">Clean Matched</option>
              </Select>
            </div>
          }
        />

        {loadingResults ? (
          <div className="p-4">
            <TableSkeleton rows={5} cols={6} />
          </div>
        ) : filteredResults.length === 0 ? (
          <div className="p-6">
            <ErrorBanner title="No Results" message="No matching records match the selected filter." />
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 border-b border-border bg-subtle text-[11px] font-semibold uppercase text-mutedText">
                <tr>
                  <th className="px-3 py-2">Trade ID</th>
                  <th className="px-3 py-2">Security</th>
                  <th className="px-3 py-2">Document</th>
                  <th className="px-3 py-2">Outcome</th>
                  <th className="px-3 py-2 text-right">Discrepancy Exposure</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredResults.map((res) => {
                  const t = res.tradeId ? tradeMap[res.tradeId] : undefined;
                  const isSelected = res.tradeId === selectedTradeIdForCompare;
                  return (
                    <tr
                      key={res.id}
                      onClick={() => res.tradeId && setSelectedTradeIdForCompare(res.tradeId)}
                      className={`cursor-pointer hover:bg-subtle ${
                        isSelected ? 'bg-teal-50/40' : ''
                      }`}
                    >
                      <td className="px-3 py-2 font-mono font-semibold text-navy-800">
                        {res.tradeId ?? '—'}
                      </td>
                      <td className="px-3 py-2">{t?.symbol ?? '—'}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-mutedText">
                        {res.documentId ?? 'None'}
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge status={res.outcome} />
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatInrFromPaise(res.grossDiscrepancyPaise)}
                      </td>
                      <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {res.tradeId && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedTradeIdForCompare(res.tradeId!)}
                            >
                              <Scale className="h-3 w-3" /> Compare
                            </Button>
                          )}
                          {res.outcome === 'AMBIGUOUS_CANDIDATES' &&
                            res.candidateTradeIds &&
                            can('matching:run') && (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() =>
                                  bindCandidate.mutate({
                                    resultId: res.id,
                                    tradeId: res.candidateTradeIds![0],
                                  })
                                }
                              >
                                <CheckCircle2 className="h-3 w-3" /> Bind {res.candidateTradeIds[0]}
                              </Button>
                            )}
                          {res.tradeId && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => navigate(`/trades/${res.tradeId}`)}
                            >
                              <ArrowLeftRight className="h-3 w-3" /> Details
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Side-by-Side Trade Comparison (Screen 11) */}
      {activeTrade && (
        <TradeComparisonView
          trade={activeTrade}
          comparison={activeComparison}
          onInspectEvidence={(docId) => navigate(`/extraction-review/${docId}`)}
        />
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, FileSearch, Sparkles } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { Button, Card, CardHeader } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { formatInrFromPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';
import type { MatchingResult, Trade } from '@/types/domain';

interface TradeComparisonViewProps {
  trade: Trade;
  comparison?: MatchingResult;
  onInspectEvidence?: (documentId: string) => void;
}

export const TradeComparisonView: React.FC<TradeComparisonViewProps> = ({
  trade,
  comparison,
  onInspectEvidence,
}) => {
  const { can } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [onlyDiscrepancies, setOnlyDiscrepancies] = useState(false);

  const createEx = useMutation({
    mutationFn: () => tradeSureRepo.createExceptionFromComparison(trade.id),
    onSuccess: (ex) => {
      queryClient.invalidateQueries({ queryKey: ['exceptions'] });
      toast({
        title: `Exception ${ex.id} ready`,
        description: 'Navigated to exception investigation case.',
        variant: 'info',
      });
      navigate(`/exceptions/${ex.id}`);
    },
  });

  if (!comparison || comparison.comparisons.length === 0) {
    return (
      <Card>
        <CardHeader title="Side-by-Side Trade Comparison" />
        <div className="p-6 text-center text-xs text-mutedText">
          <p className="font-medium text-navy-800">No broker confirmation linked for comparison.</p>
          <p className="mt-1">
            Upload or verify a broker confirmation in Document Center, then run Trade Matching.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="outline" onClick={() => navigate('/documents')}>
              Open Document Center
            </Button>
            {can('exception:investigate') && (
              <Button variant="danger" onClick={() => createEx.mutate()}>
                <AlertTriangle className="h-3.5 w-3.5" /> Open Missing-Doc Exception
              </Button>
            )}
          </div>
        </div>
      </Card>
    );
  }

  const rows = onlyDiscrepancies
    ? comparison.comparisons.filter((c) => c.status !== 'MATCH')
    : comparison.comparisons;

  const hasBreak = comparison.comparisons.some(
    (c) => c.status === 'MISMATCH' || c.status === 'MISSING',
  );

  return (
    <Card>
      <CardHeader
        title="Side-by-Side Trade Comparison (Internal OMS vs Broker Confirmation)"
        subtitle={`Outcome: ${comparison.outcome.replace(/_/g, ' ')} • Discrepancy Impact: ${formatInrFromPaise(comparison.grossDiscrepancyPaise)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-navy-800">
              <input
                type="checkbox"
                checked={onlyDiscrepancies}
                onChange={(e) => setOnlyDiscrepancies(e.target.checked)}
                className="accent-teal-700"
              />
              Discrepancies Only
            </label>
            {comparison.documentId && onInspectEvidence && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onInspectEvidence(comparison.documentId!)}
              >
                <FileSearch className="h-3.5 w-3.5" /> Source Document
              </Button>
            )}
            {hasBreak && can('exception:investigate') && (
              <Button
                size="sm"
                variant="danger"
                onClick={() => createEx.mutate()}
                disabled={createEx.isPending}
              >
                <Sparkles className="h-3.5 w-3.5" /> Open Exception / AI Investigation
              </Button>
            )}
          </div>
        }
      />

      {comparison.grossDiscrepancyPaise > 0 && (
        <div className="border-b border-critical/25 bg-critical-50/70 px-4 py-2 text-xs text-critical-800">
          <strong>Financial Impact Alert:</strong> Gross trade value discrepancy of{' '}
          <span className="font-semibold tabular-nums">
            {formatInrFromPaise(comparison.grossDiscrepancyPaise)}
          </span>{' '}
          detected between Internal OMS ({trade.omsOrderRef}) and Broker Confirmation ({comparison.documentId}).
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase tracking-wider text-mutedText">
            <tr>
              <th className="px-3 py-2">Field</th>
              <th className="px-3 py-2">Internal OMS Value</th>
              <th className="px-3 py-2">Broker Confirmation Value</th>
              <th className="px-3 py-2 text-right">Difference / Variance</th>
              <th className="px-3 py-2">Tolerance Rule</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Evidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((item) => {
              const isBreak = item.status === 'MISMATCH' || item.status === 'MISSING';
              return (
                <tr key={item.fieldKey} className={isBreak ? 'bg-critical-50/35' : ''}>
                  <td className="px-3 py-2.5 font-semibold text-navy-800">{item.fieldLabel}</td>
                  <td className="px-3 py-2.5 font-mono text-navy-800">{item.internalOmsValue}</td>
                  <td
                    className={`px-3 py-2.5 font-mono ${
                      isBreak ? 'font-semibold text-critical-800' : 'text-navy-800'
                    }`}
                  >
                    {item.brokerConfirmationValue}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                      isBreak ? 'font-semibold text-critical-800' : 'text-mutedText'
                    }`}
                  >
                    {item.varianceDisplay ?? '—'}
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-mutedText">
                    {item.toleranceRuleApplied}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-mutedText">
                    {item.evidenceRef ? (
                      <button
                        type="button"
                        onClick={() =>
                          comparison.documentId &&
                          navigate(`/extraction-review/${comparison.documentId}`)
                        }
                        className="font-mono text-teal-700 hover:underline"
                      >
                        {item.evidenceRef}
                      </button>
                    ) : (
                      'Derived'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

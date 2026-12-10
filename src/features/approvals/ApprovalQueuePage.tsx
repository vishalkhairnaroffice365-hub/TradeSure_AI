import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, HelpCircle, ShieldAlert, X } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { EmptyState, ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, SlideDrawer, Textarea } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDateTimeIst } from '@/lib/formatters';
import { formatInrFromPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';
import type { ApprovalRequest } from '@/types/domain';

export const ApprovalQueuePage: React.FC = () => {
  const { user, can } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'PENDING' | 'DECIDED'>('PENDING');
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null);
  const [comment, setComment] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const { data: approvals = [], isLoading, error, refetch } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => tradeSureRepo.listApprovals(),
  });

  const decideMut = useMutation({
    mutationFn: (payload: {
      approvalId: string;
      decision: 'APPROVED' | 'REJECTED' | 'CLARIFICATION_REQUESTED';
      comment: string;
    }) => tradeSureRepo.decideApprovalRequest(payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['approvals'] });
      queryClient.invalidateQueries({ queryKey: ['exceptions'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setSelectedApproval(null);
      setComment('');
      setDecisionError(null);
      toast({
        title: `Approval ${updated.id}: ${updated.status}`,
        description: `Case ${updated.exceptionCaseId} and audit log updated.`,
        variant: updated.status === 'APPROVED' ? 'success' : 'info',
      });
    },
    onError: (err) => {
      setDecisionError(err instanceof Error ? err.message : 'Unable to record decision.');
    },
  });

  const displayed = useMemo(() => {
    if (tab === 'PENDING') return approvals.filter((a) => a.status === 'PENDING');
    return approvals.filter((a) => a.status !== 'PENDING');
  }, [approvals, tab]);

  const pendingCount = approvals.filter((a) => a.status === 'PENDING').length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Supervisor Approval Queue (Maker-Checker)"
        description="Human governance gate: Operations Supervisors review, approve, or reject analyst-submitted corrective actions."
        badge={<StatusBadge status="PENDING_APPROVAL" labelOverride={`${pendingCount} Pending`} />}
      />

      {!can('approval:decide') && (
        <div className="flex items-center gap-2 rounded-md border border-info/30 bg-info-50 px-3.5 py-2.5 text-xs text-info-800">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            View-Only Governance Mode: Only an <strong>Operations Supervisor</strong> (e.g., Vishal
            Khairnar) can approve or reject submitted requests.
          </span>
        </div>
      )}

      <div className="flex gap-2 border-b border-border">
        <button
          type="button"
          onClick={() => setTab('PENDING')}
          className={`border-b-2 px-3 py-2 text-xs font-medium ${
            tab === 'PENDING'
              ? 'border-teal-700 font-semibold text-teal-800'
              : 'border-transparent text-mutedText hover:text-navy-800'
          }`}
        >
          Pending Review ({pendingCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('DECIDED')}
          className={`border-b-2 px-3 py-2 text-xs font-medium ${
            tab === 'DECIDED'
              ? 'border-teal-700 font-semibold text-teal-800'
              : 'border-transparent text-mutedText hover:text-navy-800'
          }`}
        >
          Decision History ({approvals.length - pendingCount})
        </button>
      </div>

      {error ? (
        <ErrorBanner message="Failed to load approval queue." onRetry={() => refetch()} />
      ) : isLoading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : displayed.length === 0 ? (
        <EmptyState
          title="No approval items in this view"
          description="Analyst-submitted corrective actions from Exception Case Details appear here."
        />
      ) : (
        <Card>
          <CardHeader title={`${tab === 'PENDING' ? 'Pending' : 'Completed'} Approvals`} />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-border bg-subtle text-[11px] font-semibold uppercase text-mutedText">
                <tr>
                  <th className="px-3 py-2">Approval ID</th>
                  <th className="px-3 py-2">Case / Trade</th>
                  <th className="px-3 py-2">Requested Action</th>
                  <th className="px-3 py-2">Maker</th>
                  <th className="px-3 py-2 text-right">Financial Impact</th>
                  <th className="px-3 py-2">Priority</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {displayed.map((app) => (
                  <tr key={app.id} className="hover:bg-subtle/60">
                    <td className="px-3 py-2.5 font-mono font-semibold text-navy-800">{app.id}</td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/exceptions/${app.exceptionCaseId}`)}
                        className="font-mono font-medium text-teal-700 hover:underline"
                      >
                        {app.exceptionCaseId}
                      </button>
                      <p className="font-mono text-[10px] text-mutedText">{app.tradeId ?? '—'}</p>
                    </td>
                    <td className="px-3 py-2.5 max-w-[240px]">
                      <p className="font-medium text-navy-800">
                        {app.actionType.replace(/_/g, ' ')}
                      </p>
                      <p className="truncate text-[10px] text-mutedText">{app.proposedPayloadSummary}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p>{app.requestedByName}</p>
                      <p className="text-[10px] text-mutedText">
                        {formatDateTimeIst(app.requestedAt)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                      {formatInrFromPaise(app.financialImpact.amountPaise)}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={app.priorityLevel} />
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-3 py-2.5">
                      <Button
                        size="sm"
                        variant={app.status === 'PENDING' && can('approval:decide') ? 'primary' : 'outline'}
                        onClick={() => {
                          setSelectedApproval(app);
                          setComment('');
                          setDecisionError(null);
                        }}
                      >
                        {app.status === 'PENDING' && can('approval:decide') ? 'Decide' : 'Inspect'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <SlideDrawer
        open={Boolean(selectedApproval)}
        onOpenChange={(o) => !o && setSelectedApproval(null)}
        title={selectedApproval ? `Approval Review — ${selectedApproval.id}` : 'Approval Review'}
        description={selectedApproval ? `Exception ${selectedApproval.exceptionCaseId} • Maker: ${selectedApproval.requestedByName}` : undefined}
      >
        {selectedApproval && (
          <div className="space-y-4 text-xs">
            {decisionError && <ErrorBanner message={decisionError} />}

            <div className="rounded border border-border bg-subtle p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-navy-800">
                  {selectedApproval.actionType.replace(/_/g, ' ')}
                </span>
                <StatusBadge status={selectedApproval.status} />
              </div>
              <p>
                <strong>Financial Impact:</strong>{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {formatInrFromPaise(selectedApproval.financialImpact.amountPaise)}
                </span>
              </p>
              <p>
                <strong>Proposed Action:</strong> {selectedApproval.proposedPayloadSummary}
              </p>
              <p>
                <strong>Maker Justification:</strong> {selectedApproval.justification}
              </p>
              <p>
                <strong>Supporting Evidence:</strong> {selectedApproval.supportingEvidenceSummary}
              </p>
            </div>

            {selectedApproval.decisionComment && (
              <div className="rounded border border-border bg-surface p-3">
                <p className="font-semibold text-navy-800">
                  Supervisor Decision ({selectedApproval.reviewedByName})
                </p>
                <p className="mt-1 text-navy-800">{selectedApproval.decisionComment}</p>
              </div>
            )}

            {selectedApproval.status === 'PENDING' && can('approval:decide') && (
              <div className="space-y-3 border-t border-border pt-3">
                {selectedApproval.requestedByUserId === user?.id ? (
                  <ErrorBanner
                    title="Maker-Checker Separation"
                    message="You submitted this request and cannot approve or reject your own action."
                  />
                ) : (
                  <>
                    <div>
                      <label className="mb-1 block font-medium text-navy-800">
                        Supervisor Review Comment (Mandatory)
                      </label>
                      <Textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Record audit rationale for approval, rejection, or clarification..."
                      />
                    </div>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button
                        variant="outline"
                        disabled={decideMut.isPending}
                        onClick={() =>
                          decideMut.mutate({
                            approvalId: selectedApproval.id,
                            decision: 'CLARIFICATION_REQUESTED',
                            comment,
                          })
                        }
                      >
                        <HelpCircle className="h-3.5 w-3.5" /> Request Clarification
                      </Button>
                      <Button
                        variant="danger"
                        disabled={decideMut.isPending}
                        onClick={() =>
                          decideMut.mutate({
                            approvalId: selectedApproval.id,
                            decision: 'REJECTED',
                            comment,
                          })
                        }
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                      <Button
                        variant="primary"
                        disabled={decideMut.isPending}
                        onClick={() =>
                          decideMut.mutate({
                            approvalId: selectedApproval.id,
                            decision: 'APPROVED',
                            comment,
                          })
                        }
                      >
                        <Check className="h-3.5 w-3.5" /> Approve Action
                      </Button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </SlideDrawer>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MessageSquarePlus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, Select, Textarea } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { AIInvestigationPanel } from '@/features/investigation/AIInvestigationPanel';
import { TradeComparisonView } from '@/features/matching/TradeComparisonView';
import { formatDateTimeIst, formatHoursRemaining } from '@/lib/formatters';
import { formatInrFromPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';
import type { CorrectiveActionType } from '@/types/domain';

export const ExceptionCaseDetailsPage: React.FC = () => {
  const { caseId = '' } = useParams();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [commentText, setCommentText] = useState('');
  const [actionType, setActionType] = useState<CorrectiveActionType>('REQUEST_BROKER_AMENDMENT');
  const [justification, setJustification] = useState('');
  const [proposedSummary, setProposedSummary] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: exCase, isLoading } = useQuery({
    queryKey: ['exception', caseId],
    queryFn: () => tradeSureRepo.getExceptionById(caseId),
  });
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });
  const { data: trade } = useQuery({
    queryKey: ['trade', exCase?.tradeId],
    queryFn: () => tradeSureRepo.getTradeById(exCase!.tradeId!),
    enabled: Boolean(exCase?.tradeId),
  });
  const { data: comparison } = useQuery({
    queryKey: ['tradeComparison', exCase?.tradeId],
    queryFn: () => tradeSureRepo.getTradeComparison(exCase!.tradeId!),
    enabled: Boolean(exCase?.tradeId),
  });
  const { data: approvals = [] } = useQuery({
    queryKey: ['approvals'],
    queryFn: () => tradeSureRepo.listApprovals(),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['exception', caseId] });
    queryClient.invalidateQueries({ queryKey: ['exceptions'] });
    queryClient.invalidateQueries({ queryKey: ['approvals'] });
    queryClient.invalidateQueries({ queryKey: ['trades'] });
    queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  const assignMut = useMutation({
    mutationFn: (assigneeId: string) => tradeSureRepo.assignException(caseId, assigneeId),
    onSuccess: () => {
      invalidateAll();
      toast({ title: 'Case assignee updated', variant: 'success' });
    },
  });

  const escalateMut = useMutation({
    mutationFn: () =>
      tradeSureRepo.updateExceptionStatus(
        caseId,
        'ESCALATED_OVERDUE',
        'Escalated due to T+1 cutoff proximity.',
      ),
    onSuccess: () => {
      invalidateAll();
      toast({ title: 'Case escalated', variant: 'info' });
    },
  });

  const commentMut = useMutation({
    mutationFn: (msg: string) => tradeSureRepo.addCaseComment(caseId, msg),
    onSuccess: () => {
      invalidateAll();
      setCommentText('');
      toast({ title: 'Comment recorded', variant: 'success' });
    },
  });

  const submitApprovalMut = useMutation({
    mutationFn: () =>
      tradeSureRepo.submitApprovalRequest({
        exceptionCaseId: caseId,
        actionType,
        justification,
        proposedPayloadSummary:
          proposedSummary || `${actionType.replace(/_/g, ' ')} for ${caseId}`,
      }),
    onSuccess: (app) => {
      invalidateAll();
      setFormError(null);
      setJustification('');
      setProposedSummary('');
      toast({
        title: `Approval Request ${app.id} Submitted`,
        description: 'Routed to Operations Supervisor Approval Queue.',
        variant: 'success',
      });
    },
    onError: (err) => setFormError(err instanceof Error ? err.message : 'Submission error'),
  });

  const reverifyResolveMut = useMutation({
    mutationFn: () => tradeSureRepo.reverifyAndResolveException(caseId),
    onSuccess: () => {
      invalidateAll();
      toast({
        title: `${caseId} Reverified & Resolved`,
        description: 'Trade status and audit trail updated.',
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({
        title: 'Resolution Blocked',
        description: err instanceof Error ? err.message : 'Discrepancy remains unresolved.',
        variant: 'error',
      });
    },
  });

  if (isLoading) return <TableSkeleton rows={6} cols={4} />;
  if (!exCase) {
    return (
      <div className="space-y-3">
        <ErrorBanner message={`Exception case ${caseId} not found.`} />
        <Button variant="outline" onClick={() => navigate('/exceptions')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Queue
        </Button>
      </div>
    );
  }

  const caseApprovals = approvals.filter((a) => a.exceptionCaseId === exCase.id);
  const assignee = users.find((u) => u.id === exCase.assignedToUserId);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => navigate('/exceptions')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Exception Queue
        </Button>
      </div>

      <PageHeader
        title={`${exCase.id} — ${exCase.exceptionType.replace(/_/g, ' ')}`}
        description={exCase.summary}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={exCase.riskAssessment.priorityLevel} />
            <StatusBadge status={exCase.status} />
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {exCase.tradeId && (
              <Button variant="outline" onClick={() => navigate(`/trades/${exCase.tradeId}`)}>
                Open Trade {exCase.tradeId}
              </Button>
            )}
            {can('exception:investigate') && exCase.status !== 'RESOLVED' && (
              <Button variant="outline" onClick={() => escalateMut.mutate()}>
                <AlertTriangle className="h-3.5 w-3.5 text-warning" /> Escalate
              </Button>
            )}
            {can('exception:resolve') && exCase.status !== 'RESOLVED' && (
              <Button
                variant="primary"
                onClick={() => reverifyResolveMut.mutate()}
                disabled={reverifyResolveMut.isPending}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {reverifyResolveMut.isPending ? 'Reverifying...' : 'Reverify & Resolve'}
              </Button>
            )}
          </div>
        }
      />

      {/* Risk & SLA Summary Strip */}
      <div className="grid gap-3 rounded-md border border-border bg-surface p-3.5 text-xs sm:grid-cols-5">
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Financial Exposure</p>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-critical-800">
            {formatInrFromPaise(exCase.riskAssessment.financialExposure.amountPaise)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Simulated Risk Score</p>
          <p className="mt-0.5 font-mono font-semibold tabular-nums text-navy-800">
            {exCase.riskAssessment.priorityScore} / 100
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">T+1 Cutoff Remaining</p>
          <p
            className={`mt-0.5 font-semibold tabular-nums ${
              exCase.riskAssessment.isOverdue ? 'text-critical-800' : 'text-warning-800'
            }`}
          >
            {formatHoursRemaining(exCase.riskAssessment.hoursToSettlementCutoff)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Assigned Owner</p>
          {can('exception:assign_any') ? (
            <Select
              value={exCase.assignedToUserId ?? ''}
              onChange={(e) => e.target.value && assignMut.mutate(e.target.value)}
              className="mt-0.5 h-7 w-full"
            >
              <option value="">Unassigned</option>
              {users
                .filter((u) => u.role === 'ANALYST' || u.role === 'SUPERVISOR')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
            </Select>
          ) : (
            <div className="mt-0.5 flex items-center gap-2">
              <span className="font-medium text-navy-800">
                {assignee?.fullName ?? 'Unassigned'}
              </span>
              {!assignee && can('exception:assign_self') && user && (
                <Button size="sm" variant="outline" onClick={() => assignMut.mutate(user.id)}>
                  Claim
                </Button>
              )}
            </div>
          )}
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Evidence Document</p>
          {exCase.documentId ? (
            <button
              type="button"
              onClick={() => navigate(`/extraction-review/${exCase.documentId}`)}
              className="mt-0.5 font-mono font-medium text-teal-700 hover:underline"
            >
              {exCase.documentId}
            </button>
          ) : (
            <p className="mt-0.5 text-mutedText">Missing Document</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Comparison, Maker Action Form, Approvals, Comments */}
        <div className="space-y-4 lg:col-span-7">
          {trade && (
            <TradeComparisonView
              trade={trade}
              comparison={comparison}
              onInspectEvidence={(docId) => navigate(`/extraction-review/${docId}`)}
            />
          )}

          {/* Corrective Action Submission (Maker) */}
          {can('exception:submit_approval') && exCase.status !== 'RESOLVED' && (
            <Card>
              <CardHeader
                title="Submit Corrective Action for Supervisor Approval (Maker)"
                subtitle="Human Supervisor sign-off is required before closing material discrepancies."
              />
              <div className="space-y-3 p-4 text-xs">
                {formError && <ErrorBanner message={formError} />}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium text-navy-800">Action Type</label>
                    <Select
                      value={actionType}
                      onChange={(e) => setActionType(e.target.value as CorrectiveActionType)}
                      className="w-full"
                    >
                      <option value="REQUEST_BROKER_AMENDMENT">Request Broker Amendment</option>
                      <option value="ACCEPT_REVISED_CONFIRMATION">
                        Accept Revised Confirmation (v2+)
                      </option>
                      <option value="CORRECT_SSI_MAPPING">Request SSI Re-Affirmation</option>
                      <option value="UPDATE_INTERNAL_OMS_NOTE">Propose Internal OMS Adjustment</option>
                      <option value="DISCARD_DUPLICATE_DOC">Discard Duplicate Document</option>
                      <option value="HOLD_SETTLEMENT">Hold Settlement Instruction</option>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-navy-800">
                      Proposed Action Summary
                    </label>
                    <Input
                      value={proposedSummary}
                      onChange={(e) => setProposedSummary(e.target.value)}
                      placeholder="e.g., Request v2 PDF from Kotak at INR 1,500.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-navy-800">
                    Evidence-Backed Justification
                  </label>
                  <Textarea
                    rows={3}
                    value={justification}
                    onChange={(e) => setJustification(e.target.value)}
                    placeholder="Cite OMS values, Document Evidence Passport lines, or counterparty response..."
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    variant="primary"
                    disabled={submitApprovalMut.isPending || !justification.trim()}
                    onClick={() => submitApprovalMut.mutate()}
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitApprovalMut.isPending ? 'Submitting...' : 'Submit for Supervisor Approval'}
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Approval History */}
          <Card>
            <CardHeader title={`Approval History (${caseApprovals.length})`} />
            <div className="divide-y divide-border text-xs">
              {caseApprovals.length === 0 ? (
                <p className="p-4 text-mutedText">No approval requests submitted for this case yet.</p>
              ) : (
                caseApprovals.map((app) => (
                  <div key={app.id} className="space-y-1 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-navy-800">
                        {app.id} • {app.actionType.replace(/_/g, ' ')}
                      </span>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="text-navy-800">{app.justification}</p>
                    <p className="text-[11px] text-mutedText">
                      Maker: {app.requestedByName} ({formatDateTimeIst(app.requestedAt)})
                      {app.reviewedByName ? ` • Checker: ${app.reviewedByName}` : ''}
                    </p>
                    {app.decisionComment && (
                      <p className="rounded bg-subtle px-2.5 py-1.5 text-[11px] text-navy-800">
                        <strong>Supervisor Comment:</strong> {app.decisionComment}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Comments */}
          <Card>
            <CardHeader title={`Case Notes & Timeline (${exCase.comments.length})`} />
            <div className="space-y-3 p-4 text-xs">
              {exCase.comments.map((c) => (
                <div key={c.id} className="rounded border border-border bg-subtle p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-navy-800">
                      {c.authorName} ({c.authorRole})
                    </span>
                    <span className="text-mutedText">{formatDateTimeIst(c.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-navy-800">{c.message}</p>
                </div>
              ))}
              {can('exception:investigate') && (
                <div className="flex gap-2">
                  <Input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add investigation note..."
                  />
                  <Button
                    variant="outline"
                    disabled={!commentText.trim() || commentMut.isPending}
                    onClick={() => commentMut.mutate(commentText)}
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" /> Add Note
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right: Connected AI Investigation */}
        <div className="lg:col-span-5">
          <AIInvestigationPanel
            exceptionCaseId={exCase.id}
            onAdoptAction={(act, draft) => {
              setActionType(act.actionType);
              setProposedSummary(act.title);
              setJustification(
                `${act.rationale} ${draft ? 'Broker clarification prepared.' : ''}`.trim(),
              );
              toast({
                title: 'Action populated in Maker form',
                description: 'Review justification and submit for Supervisor approval.',
                variant: 'info',
              });
            }}
          />
          {exCase.status === 'RESOLVED' && (
            <div className="mt-3 flex items-center gap-2 rounded-md border border-teal-700/30 bg-teal-50 p-3 text-xs text-teal-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Exception resolved and recorded in immutable Audit Log.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

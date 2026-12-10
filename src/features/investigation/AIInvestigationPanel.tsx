import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Copy, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { ConfidenceIndicator, StatusBadge } from '@/components/feedback/StatusBadge';
import { ErrorBanner, SkeletonBlock } from '@/components/feedback/StatePanels';
import { Button, Card, CardHeader, Textarea } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { tradeSureRepo } from '@/services/repositories';
import type { RecommendedAction } from '@/types/domain';

interface AIInvestigationPanelProps {
  exceptionCaseId: string;
  onAdoptAction?: (action: RecommendedAction, draftText: string) => void;
}

export const AIInvestigationPanel: React.FC<AIInvestigationPanelProps> = ({
  exceptionCaseId,
  onAdoptAction,
}) => {
  const { can } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [refreshTick, setRefreshTick] = useState(0);
  const [draftOverride, setDraftOverride] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState(false);

  const { data: investigation, isLoading, error } = useQuery({
    queryKey: ['aiInvestigation', exceptionCaseId, refreshTick],
    queryFn: () => tradeSureRepo.getOrRunAIInvestigation(exceptionCaseId, refreshTick > 0),
    enabled: Boolean(exceptionCaseId),
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader title="Simulated AI Investigation" />
        <div className="space-y-3 p-4">
          <SkeletonBlock className="h-4 w-3/4" />
          <SkeletonBlock className="h-16 w-full" />
          <SkeletonBlock className="h-24 w-full" />
        </div>
      </Card>
    );
  }

  if (error || !investigation) {
    return (
      <ErrorBanner
        message="Unable to load simulated AI investigation."
        onRetry={() => setRefreshTick((t) => t + 1)}
      />
    );
  }

  const isFallback = investigation.status === 'UNAVAILABLE_FALLBACK' || manualMode;
  const draftText = draftOverride ?? investigation.brokerClarificationDraft;

  return (
    <Card>
      <CardHeader
        title="Simulated AI Investigation"
        subtitle="Evidence-backed explanation & recommendations (requires human approval)"
        actions={
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setManualMode((m) => !m)}
            >
              {manualMode ? 'Show AI Analysis' : 'Manual Worksheet'}
            </Button>
            {can('ai:run') && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRefreshTick((t) => t + 1)}
              >
                <RefreshCw className="h-3 w-3" /> Refresh
              </Button>
            )}
          </div>
        }
      />

      <div className="space-y-4 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-info/25 bg-info-50 px-3 py-2 text-[11px] text-info-800">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles className="h-3.5 w-3.5" />
            Simulated AI Mode • Grounded strictly in verified mock records
          </span>
          {investigation.confidenceScore > 0 && (
            <ConfidenceIndicator score={investigation.confidenceScore} />
          )}
        </div>

        {isFallback ? (
          <div className="space-y-3 rounded border border-warning/40 bg-warning-50 p-3.5 text-warning-800">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  {investigation.status === 'UNAVAILABLE_FALLBACK'
                    ? 'AI Service Unavailable — Manual Investigation Fallback Active'
                    : 'Manual Investigation Worksheet'}
                </p>
                <p className="mt-0.5 text-[11px]">
                  {investigation.detailedExplanation} Use the Trade Comparison table and Evidence
                  Passport on the left to prepare your corrective action directly.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase text-mutedText">
                Discrepancy Explanation
              </p>
              <p className="leading-relaxed text-navy-800">{investigation.detailedExplanation}</p>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase text-mutedText">
                Possible Root Causes
              </p>
              <ul className="list-disc space-y-1 pl-4 text-navy-800">
                {investigation.possibleRootCauses.map((cause, idx) => (
                  <li key={idx}>{cause}</li>
                ))}
              </ul>
            </div>

            {investigation.citedEvidence.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase text-mutedText">
                  Supporting Trade Evidence Citations
                </p>
                <div className="space-y-1.5">
                  {investigation.citedEvidence.map((cite) => (
                    <div
                      key={cite.evidenceId}
                      className="rounded border border-border bg-subtle p-2.5 font-mono text-[11px]"
                    >
                      <p className="font-sans font-semibold text-navy-800">
                        {cite.label} — {cite.locationReference}
                      </p>
                      <p className="mt-0.5 text-teal-800">&ldquo;{cite.sourceText}&rdquo;</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {investigation.similarHistoricalCaseIds.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase text-mutedText">
                  Controlled Historical Precedents (Approved Resolutions)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {investigation.similarHistoricalCaseIds.map((hid) => (
                    <button
                      key={hid}
                      type="button"
                      onClick={() => navigate(`/exceptions/${hid}`)}
                      className="inline-flex items-center gap-1 rounded border border-border bg-subtle px-2 py-1 font-mono text-[11px] font-medium text-teal-800 hover:border-teal-700"
                    >
                      <CheckCircle2 className="h-3 w-3" /> {hid}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase text-mutedText">
                Recommended Corrective Actions (Human Approval Required)
              </p>
              <div className="space-y-2">
                {investigation.recommendedActions.map((act) => (
                  <div
                    key={act.id}
                    className="rounded border border-border bg-surface p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-navy-800">{act.title}</p>
                        <p className="mt-0.5 text-[11px] text-mutedText">{act.rationale}</p>
                        <p className="mt-1 text-[11px] font-medium text-teal-800">
                          Impact: {act.estimatedImpactSummary}
                        </p>
                      </div>
                      <StatusBadge status="PENDING_APPROVAL" labelOverride="Supervisor Req." />
                    </div>
                    {onAdoptAction && can('exception:submit_approval') && (
                      <div className="mt-2 flex justify-end">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => onAdoptAction(act, draftText)}
                        >
                          Select & Populate Action Form
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-semibold uppercase text-mutedText">
                  Draft Broker Clarification (Not Sent Externally)
                </label>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    navigator.clipboard?.writeText(draftText);
                    toast({ title: 'Clarification draft copied to clipboard', variant: 'info' });
                  }}
                >
                  <Copy className="h-3 w-3" /> Copy Draft
                </Button>
              </div>
              <Textarea
                rows={5}
                value={draftText}
                onChange={(e) => setDraftOverride(e.target.value)}
                className="font-mono text-[11px]"
              />
            </div>

            <div className="flex items-start gap-2 rounded border border-border bg-subtle p-2.5 text-[11px] text-mutedText">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-800" />
              <span>{investigation.limitationsNotice}</span>
            </div>
          </>
        )}
      </div>
    </Card>
  );
};

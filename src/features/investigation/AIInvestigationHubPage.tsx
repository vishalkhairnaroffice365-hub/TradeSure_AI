import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Sparkles } from 'lucide-react';
import { EmptyState, TableSkeleton } from '@/components/feedback/StatePanels';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Select } from '@/components/ui/Primitives';
import { AIInvestigationPanel } from '@/features/investigation/AIInvestigationPanel';
import { formatInrFromPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';

export const AIInvestigationHubPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: exceptions = [], isLoading } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });

  const [selectedCaseId, setSelectedCaseId] = useState<string>('EX-2026-001');
  const activeCase =
    exceptions.find((e) => e.id === selectedCaseId) ??
    exceptions.find((e) => e.status !== 'RESOLVED') ??
    exceptions[0];

  if (isLoading) return <TableSkeleton rows={6} cols={4} />;
  if (!activeCase) {
    return (
      <EmptyState
        title="No Exception Cases Available"
        description="AI Investigation operates strictly on active trade discrepancies and exception evidence."
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Investigation Workspace"
        description="Anchored strictly to real mock trade discrepancies and Trade Evidence Passports (never an ungrounded generic chatbot)."
        badge={
          <span className="inline-flex items-center gap-1 rounded border border-info/30 bg-info-50 px-2 py-0.5 text-[11px] font-semibold text-info-800">
            <Sparkles className="h-3 w-3" /> Simulated Explainable AI
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Select exception case to investigate"
              value={activeCase.id}
              onChange={(e) => setSelectedCaseId(e.target.value)}
            >
              {exceptions.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.id} — {ex.exceptionType.replace(/_/g, ' ')} ({ex.riskAssessment.priorityLevel})
                </option>
              ))}
            </Select>
            <Button variant="primary" onClick={() => navigate(`/exceptions/${activeCase.id}`)}>
              Open Full Case & Action Form <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4 h-fit">
          <CardHeader title="Selected Case Context" />
          <div className="space-y-3 p-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-navy-800">{activeCase.id}</span>
              <StatusBadge status={activeCase.riskAssessment.priorityLevel} />
              <StatusBadge status={activeCase.status} />
            </div>
            <p className="text-navy-800">{activeCase.summary}</p>
            <div className="rounded bg-subtle p-3 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-mutedText">Trade Reference:</span>
                <span className="font-mono font-semibold">{activeCase.tradeId ?? 'Missing OMS'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-mutedText">Document Reference:</span>
                <span className="font-mono font-semibold">{activeCase.documentId ?? 'Missing Doc'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-mutedText">Financial Exposure:</span>
                <span className="font-mono font-semibold tabular-nums text-critical-800">
                  {formatInrFromPaise(activeCase.riskAssessment.financialExposure.amountPaise)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-mutedText">Priority Score:</span>
                <span className="font-mono font-semibold tabular-nums">
                  {activeCase.riskAssessment.priorityScore}/100
                </span>
              </div>
            </div>
            {activeCase.tradeId && (
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => navigate(`/trades/${activeCase.tradeId}?tab=comparison`)}
              >
                Inspect Trade Comparison Matrix
              </Button>
            )}
          </div>
        </Card>

        <div className="lg:col-span-8">
          <AIInvestigationPanel
            exceptionCaseId={activeCase.id}
            onAdoptAction={() => navigate(`/exceptions/${activeCase.id}`)}
          />
        </div>
      </div>
    </div>
  );
};

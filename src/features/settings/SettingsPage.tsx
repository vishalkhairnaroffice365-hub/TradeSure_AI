import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Save } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, ModalDialog, Select } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { tradeSureRepo } from '@/services/repositories';
import type { AppSettings } from '@/types/domain';

export const SettingsPage: React.FC = () => {
  const { can } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const editable = can('admin:settings');

  const { data: settings, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => tradeSureRepo.getSettings(),
  });

  const [form, setForm] = useState<AppSettings | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  useEffect(() => {
    if (settings) setForm(structuredClone(settings));
  }, [settings]);

  const saveMut = useMutation({
    mutationFn: (next: AppSettings) => tradeSureRepo.updateSettings(next),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setValidationError(null);
      toast({ title: 'Simulated settings saved', variant: 'success' });
    },
  });

  const resetDemoMut = useMutation({
    mutationFn: () => tradeSureRepo.resetDemoData(),
    onSuccess: () => {
      queryClient.invalidateQueries();
      setResetDialogOpen(false);
      toast({
        title: 'Demo dataset reset',
        description: 'All 100 trades, 70 docs, and 25 exceptions restored to initial state.',
        variant: 'info',
      });
    },
  });

  if (isLoading || !form) return <TableSkeleton rows={6} cols={3} />;

  const weightSum =
    form.riskWeights.exposureWeightPct +
    form.riskWeights.deadlineWeightPct +
    form.riskWeights.counterpartyWeightPct +
    form.riskWeights.severityWeightPct;

  const handleSave = () => {
    if (weightSum !== 100) {
      setValidationError(`Risk weights must total 100% (currently ${weightSum}%).`);
      return;
    }
    if (form.matchingTolerances.priceTolerancePaise < 0) {
      setValidationError('Price tolerance cannot be negative.');
      return;
    }
    saveMut.mutate(form);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <PageHeader
        title="Application & Rule Settings (Simulated)"
        description="Configure deterministic matching tolerances, deadline-aware risk weights, AI fallback testing, and demo state reset."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="danger" onClick={() => setResetDialogOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
            </Button>
            {editable && (
              <Button variant="primary" onClick={handleSave} disabled={saveMut.isPending}>
                <Save className="h-3.5 w-3.5" /> Save Configuration
              </Button>
            )}
          </div>
        }
      />

      {validationError && <ErrorBanner title="Configuration Error" message={validationError} />}

      <div className="grid gap-4 md:grid-cols-2 text-xs">
        <Card>
          <CardHeader title="Deterministic Matching Tolerances" />
          <div className="space-y-3 p-4">
            <div>
              <label className="mb-1 block font-medium">Price Tolerance (Paise)</label>
              <Input
                type="number"
                disabled={!editable}
                value={form.matchingTolerances.priceTolerancePaise}
                onChange={(e) =>
                  setForm({
                    ...form,
                    matchingTolerances: {
                      ...form.matchingTolerances,
                      priceTolerancePaise: Number(e.target.value),
                    },
                  })
                }
              />
              <p className="mt-0.5 text-[10px] text-mutedText">
                100 paise = INR 1.00. Default 5 paise (INR 0.05) catches material breaks.
              </p>
            </div>
            <div>
              <label className="mb-1 block font-medium">Quantity Tolerance (Shares)</label>
              <Input
                type="number"
                disabled={!editable}
                value={form.matchingTolerances.quantityToleranceShares}
                onChange={(e) =>
                  setForm({
                    ...form,
                    matchingTolerances: {
                      ...form.matchingTolerances,
                      quantityToleranceShares: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Settlement Date Tolerance (Days)</label>
              <Input
                type="number"
                disabled={!editable}
                value={form.matchingTolerances.settlementDateToleranceDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    matchingTolerances: {
                      ...form.matchingTolerances,
                      settlementDateToleranceDays: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Risk Prioritization Weights"
            subtitle={`Current Total: ${weightSum}% (Must equal 100%)`}
          />
          <div className="grid grid-cols-2 gap-3 p-4">
            <div>
              <label className="mb-1 block font-medium">Financial Exposure %</label>
              <Input
                type="number"
                disabled={!editable}
                value={form.riskWeights.exposureWeightPct}
                onChange={(e) =>
                  setForm({
                    ...form,
                    riskWeights: {
                      ...form.riskWeights,
                      exposureWeightPct: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">T+1 Deadline %</label>
              <Input
                type="number"
                disabled={!editable}
                value={form.riskWeights.deadlineWeightPct}
                onChange={(e) =>
                  setForm({
                    ...form,
                    riskWeights: {
                      ...form.riskWeights,
                      deadlineWeightPct: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Counterparty Risk %</label>
              <Input
                type="number"
                disabled={!editable}
                value={form.riskWeights.counterpartyWeightPct}
                onChange={(e) =>
                  setForm({
                    ...form,
                    riskWeights: {
                      ...form.riskWeights,
                      counterpartyWeightPct: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Discrepancy Severity %</label>
              <Input
                type="number"
                disabled={!editable}
                value={form.riskWeights.severityWeightPct}
                onChange={(e) =>
                  setForm({
                    ...form,
                    riskWeights: {
                      ...form.riskWeights,
                      severityWeightPct: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Simulated AI & Evidence Safety" />
          <div className="space-y-3 p-4">
            <div>
              <label className="mb-1 block font-medium">
                Manual Extraction Review Confidence Threshold (%)
              </label>
              <Input
                type="number"
                disabled={!editable}
                value={form.aiConfig.manualReviewConfidenceThreshold}
                onChange={(e) =>
                  setForm({
                    ...form,
                    aiConfig: {
                      ...form.aiConfig,
                      manualReviewConfidenceThreshold: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                disabled={!editable}
                checked={form.aiConfig.simulateServiceOutage}
                onChange={(e) =>
                  setForm({
                    ...form,
                    aiConfig: {
                      ...form.aiConfig,
                      simulateServiceOutage: e.target.checked,
                    },
                  })
                }
                className="accent-teal-700"
              />
              <span>
                Simulate AI Service Outage (verifies clean Manual Investigation Fallback)
              </span>
            </label>
          </div>
        </Card>

        <Card>
          <CardHeader title="Display & Formatting Preferences" />
          <div className="space-y-3 p-4">
            <div>
              <label className="mb-1 block font-medium">Date Format</label>
              <Select
                disabled={!editable}
                value={form.dateFormat}
                onChange={(e) =>
                  setForm({
                    ...form,
                    dateFormat: e.target.value as AppSettings['dateFormat'],
                  })
                }
                className="w-full"
              >
                <option value="DD-MMM-YYYY">10 Dec 2026 (DD-MMM-YYYY)</option>
                <option value="YYYY-MM-DD">2026-12-10 (ISO YYYY-MM-DD)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Table Density</label>
              <Select
                disabled={!editable}
                value={form.tableDensity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tableDensity: e.target.value as AppSettings['tableDensity'],
                  })
                }
                className="w-full"
              >
                <option value="BALANCED">Balanced (42px)</option>
                <option value="COMPACT">Compact (34px)</option>
              </Select>
            </div>
          </div>
        </Card>
      </div>

      <ModalDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        title="Reset Simulated Demo Data?"
        description="This restores all trades, uploaded documents, approvals, and audit logs back to the initial TradeSure AI demonstration snapshot."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setResetDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={resetDemoMut.isPending}
            onClick={() => resetDemoMut.mutate()}
          >
            Confirm Reset
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
};

import React, { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { ArrowLeft, CheckCircle2, FileText, GitCommitHorizontal, ShieldCheck } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { EvidencePassportPanel } from '@/components/feedback/EvidencePassportPanel';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { DocumentPreviewPane } from '@/components/layout/DocumentPreviewPane';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, SlideDrawer } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { TradeComparisonView } from '@/features/matching/TradeComparisonView';
import { formatDate, formatDateTimeIst, formatInteger } from '@/lib/formatters';
import { formatInrFromPaise } from '@/lib/money';
import { tradeSureRepo } from '@/services/repositories';

export const TradeDetailsPage: React.FC = () => {
  const { tradeId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const activeTab = searchParams.get('tab') ?? 'overview';
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);
  const [promoteReason, setPromoteReason] = useState('Verified updated broker confirmation against OMS.');

  const { data: trade, isLoading } = useQuery({
    queryKey: ['trade', tradeId],
    queryFn: () => tradeSureRepo.getTradeById(tradeId),
  });
  const { data: comparison } = useQuery({
    queryKey: ['tradeComparison', tradeId],
    queryFn: () => tradeSureRepo.getTradeComparison(tradeId),
  });
  const { data: documents = [] } = useQuery({
    queryKey: ['documents'],
    queryFn: () => tradeSureRepo.listDocuments(),
  });
  const { data: versions = [] } = useQuery({
    queryKey: ['versions', tradeId],
    queryFn: () => tradeSureRepo.listConfirmationVersions(tradeId),
  });
  const { data: settlementList = [] } = useQuery({
    queryKey: ['settlement'],
    queryFn: () => tradeSureRepo.listSettlementReadiness(),
  });
  const { data: ssis = [] } = useQuery({
    queryKey: ['ssis'],
    queryFn: () => tradeSureRepo.listSsis(),
  });
  const { data: counterparties = [] } = useQuery({
    queryKey: ['counterparties'],
    queryFn: () => tradeSureRepo.listCounterparties(),
  });
  const { data: exceptions = [] } = useQuery({
    queryKey: ['exceptions'],
    queryFn: () => tradeSureRepo.listExceptions(),
  });
  const { data: auditEvents = [] } = useQuery({
    queryKey: ['auditEvents'],
    queryFn: () => tradeSureRepo.listAuditEvents(),
  });

  const linkedDocs = documents.filter((d) => d.linkedTradeId === tradeId);
  const activeVersion = versions.find((v) => v.isAuthoritative) ?? versions[0];
  const activeDocId = activeVersion?.documentId ?? linkedDocs[0]?.id ?? '';

  const { data: extractedFields = [] } = useQuery({
    queryKey: ['extractedFields', activeDocId],
    queryFn: () => tradeSureRepo.getExtractedFields(activeDocId),
    enabled: Boolean(activeDocId),
  });

  const previewDoc = documents.find((d) => d.id === previewDocId);

  const promoteVersion = useMutation({
    mutationFn: (versionId: string) =>
      tradeSureRepo.selectAuthoritativeVersion(tradeId, versionId, promoteReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['versions', tradeId] });
      queryClient.invalidateQueries({ queryKey: ['trade', tradeId] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({
        title: 'Authoritative version updated',
        description: 'Re-run verification or resolve linked exception.',
        variant: 'success',
      });
    },
  });

  const validateSsi = useMutation({
    mutationFn: () => tradeSureRepo.validateTradeSettlement(tradeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlement'] });
      queryClient.invalidateQueries({ queryKey: ['trade', tradeId] });
      toast({ title: 'Settlement readiness re-validated', variant: 'success' });
    },
  });

  if (isLoading) return <TableSkeleton rows={6} cols={4} />;
  if (!trade) {
    return (
      <div className="space-y-3">
        <ErrorBanner message={`Trade ${tradeId} was not found in the simulated OMS book.`} />
        <Button variant="outline" onClick={() => navigate('/trades')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Trade Book
        </Button>
      </div>
    );
  }

  const cp = counterparties.find((c) => c.id === trade.counterpartyId);
  const ssiResult = settlementList.find((s) => s.tradeId === trade.id);
  const approvedSsi = ssis.find(
    (s) => s.counterpartyId === trade.counterpartyId && s.approvalStatus === 'APPROVED',
  );
  const linkedEx = exceptions.find((e) => e.tradeId === trade.id);
  const relatedAudits = auditEvents.filter(
    (a) => a.targetEntityId === trade.id || a.summary.includes(trade.id),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => navigate('/trades')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Trade Book
        </Button>
      </div>

      <PageHeader
        title={`${trade.id} — ${trade.instrumentName} (${trade.symbol})`}
        description={`OMS Ref: ${trade.omsOrderRef} • ISIN ${trade.isin} • Counterparty: ${cp?.legalName ?? trade.counterpartyId}`}
        badge={
          <div className="flex items-center gap-1.5">
            <StatusBadge status={trade.matchStatus} />
            <StatusBadge status={trade.settlementStatus} />
          </div>
        }
        actions={
          <>
            {linkedEx && (
              <Button variant="danger" onClick={() => navigate(`/exceptions/${linkedEx.id}`)}>
                Open Exception {linkedEx.id}
              </Button>
            )}
            {activeDocId && (
              <Button variant="outline" onClick={() => setPreviewDocId(activeDocId)}>
                <FileText className="h-3.5 w-3.5" /> Preview Confirmation
              </Button>
            )}
          </>
        }
      />

      {/* Financial Summary Strip */}
      <div className="grid gap-3 rounded-md border border-border bg-surface p-3.5 text-xs sm:grid-cols-5">
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Side & Quantity</p>
          <p className="mt-0.5 font-semibold tabular-nums text-navy-800">
            {trade.side} {formatInteger(trade.quantity)} shares
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">OMS Price</p>
          <p className="mt-0.5 font-mono font-semibold tabular-nums text-navy-800">
            {formatInrFromPaise(trade.price.amountPaise)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Gross Trade Value</p>
          <p className="mt-0.5 font-mono font-semibold tabular-nums text-navy-800">
            {formatInrFromPaise(trade.grossValue.amountPaise)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Trade / Settle Date</p>
          <p className="mt-0.5 tabular-nums text-navy-800">
            {formatDate(trade.tradeDate)} → {formatDate(trade.settlementDate)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase text-mutedText">Confirmation Versions</p>
          <p className="mt-0.5 font-semibold tabular-nums text-navy-800">
            {versions.length} version(s)
          </p>
        </div>
      </div>

      <TabsPrimitive.Root
        value={activeTab}
        onValueChange={(val) => setSearchParams({ tab: val })}
        className="space-y-4"
      >
        <TabsPrimitive.List className="flex flex-wrap gap-1 border-b border-border">
          {[
            { id: 'overview', label: 'Overview & Evidence Passport' },
            { id: 'comparison', label: 'Field Comparison' },
            { id: 'settlement', label: 'Settlement Readiness (3-Way)' },
            { id: 'versions', label: `Version History (${versions.length})` },
            { id: 'audit', label: `Audit Timeline (${relatedAudits.length})` },
          ].map((tab) => (
            <TabsPrimitive.Trigger
              key={tab.id}
              value={tab.id}
              className="border-b-2 border-transparent px-3 py-2 text-xs font-medium text-mutedText hover:text-navy-800 data-[state=active]:border-teal-700 data-[state=active]:font-semibold data-[state=active]:text-teal-800"
            >
              {tab.label}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>

        <TabsPrimitive.Content value="overview" className="grid gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader title="Linked Broker Confirmations" />
            <div className="divide-y divide-border text-xs">
              {linkedDocs.length === 0 ? (
                <p className="p-4 text-mutedText">No broker confirmation uploaded yet.</p>
              ) : (
                linkedDocs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy-800">
                        {d.fileName} (v{d.versionNumber})
                      </p>
                      <p className="text-[11px] text-mutedText">
                        {d.id} • {d.format} • Confidence {d.overallConfidence}%
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => setPreviewDocId(d.id)}>
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => navigate(`/extraction-review/${d.id}`)}
                      >
                        Review
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="Trade Evidence Passport"
              subtitle="Traceability of extracted fields back to original document coordinates"
            />
            <div className="p-3">
              <EvidencePassportPanel
                fields={extractedFields}
                onSelectField={() => activeDocId && setPreviewDocId(activeDocId)}
              />
            </div>
          </Card>
        </TabsPrimitive.Content>

        <TabsPrimitive.Content value="comparison">
          <TradeComparisonView
            trade={trade}
            comparison={comparison}
            onInspectEvidence={(docId) => setPreviewDocId(docId)}
          />
        </TabsPrimitive.Content>

        <TabsPrimitive.Content value="settlement">
          <Card>
            <CardHeader
              title="Three-Way Settlement Readiness (OMS ↔ Broker Confirmation ↔ Approved SSI)"
              actions={
                can('settlement:validate') && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => validateSsi.mutate()}
                    disabled={validateSsi.isPending}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Re-Validate 3-Way SSI
                  </Button>
                )
              }
            />
            <div className="p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Status:</span>
                <StatusBadge status={ssiResult?.threeWayStatus ?? trade.settlementStatus} />
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded border border-border bg-subtle p-3">
                  <p className="text-[10px] font-semibold uppercase text-mutedText">
                    1. Internal OMS SSI Ref
                  </p>
                  <p className="mt-1 font-mono font-semibold text-navy-800">{trade.internalSsiId}</p>
                  <p className="mt-0.5 text-mutedText">
                    Settle: {formatDate(trade.settlementDate)} • INR DVP
                  </p>
                </div>
                <div className="rounded border border-border bg-subtle p-3">
                  <p className="text-[10px] font-semibold uppercase text-mutedText">
                    2. Broker Confirmation SSI
                  </p>
                  <p className="mt-1 font-mono font-semibold text-navy-800">
                    {extractedFields.find((f) => f.fieldKey === 'dpId')?.extractedValue ?? 'Missing'} /{' '}
                    {extractedFields.find((f) => f.fieldKey === 'clientId')?.extractedValue ?? '—'}
                  </p>
                  <p className="mt-0.5 text-mutedText">From {activeDocId || 'No Document'}</p>
                </div>
                <div className="rounded border border-teal-700/30 bg-teal-50/40 p-3">
                  <p className="text-[10px] font-semibold uppercase text-teal-800">
                    3. Approved SSI Master
                  </p>
                  <p className="mt-1 font-mono font-semibold text-navy-800">
                    {approvedSsi
                      ? `${approvedSsi.dpIdMasked} / ${approvedSsi.clientIdMasked}`
                      : 'None Approved'}
                  </p>
                  <p className="mt-0.5 text-mutedText">
                    {approvedSsi ? `${approvedSsi.depository} • ${approvedSsi.custodianBic}` : '—'}
                  </p>
                </div>
              </div>
              {ssiResult && ssiResult.reasons.length > 0 && (
                <div className="rounded border border-warning/30 bg-warning-50 p-3 text-warning-800">
                  <p className="font-semibold">Readiness Findings:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {ssiResult.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Card>
        </TabsPrimitive.Content>

        <TabsPrimitive.Content value="versions">
          <Card>
            <CardHeader
              title="Confirmation Version Intelligence"
              subtitle="Newest confirmation is never automatically assumed authoritative without human verification."
            />
            <div className="space-y-3 p-4 text-xs">
              {versions.length === 0 ? (
                <p className="text-mutedText">No confirmation versions received for this trade.</p>
              ) : (
                <>
                  {can('extraction:verify') && versions.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 rounded border border-border bg-subtle p-2.5">
                      <span className="font-medium text-navy-800">Promotion Reason:</span>
                      <Input
                        value={promoteReason}
                        onChange={(e) => setPromoteReason(e.target.value)}
                        className="max-w-md"
                      />
                    </div>
                  )}
                  <div className="space-y-3">
                    {versions.map((ver) => (
                      <div
                        key={ver.id}
                        className={`rounded-md border p-3.5 ${
                          ver.isAuthoritative
                            ? 'border-teal-700 bg-teal-50/30'
                            : 'border-border bg-surface'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <GitCommitHorizontal className="h-4 w-4 text-teal-700" />
                            <span className="font-semibold text-navy-800">
                              Version v{ver.versionNumber} ({ver.documentId})
                            </span>
                            <StatusBadge status={ver.approvalStatus} />
                            {ver.isAuthoritative && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Active Authoritative
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPreviewDocId(ver.documentId)}
                            >
                              Preview Doc
                            </Button>
                            {can('extraction:verify') && !ver.isAuthoritative && (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => promoteVersion.mutate(ver.id)}
                                disabled={promoteVersion.isPending}
                              >
                                Select as Authoritative
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="mt-2 grid gap-2 rounded bg-subtle p-2.5 font-mono text-[11px] sm:grid-cols-4">
                          <span>Price: INR {ver.extractedSnapshot.priceDecimal}</span>
                          <span>Qty: {formatInteger(ver.extractedSnapshot.quantity)}</span>
                          <span>Settle: {ver.extractedSnapshot.settlementDate}</span>
                          <span>
                            SSI: {ver.extractedSnapshot.dpId}/{ver.extractedSnapshot.clientId}
                          </span>
                        </div>

                        {ver.amendmentReason && (
                          <p className="mt-2 text-navy-800">
                            <strong>Amendment Reason:</strong> {ver.amendmentReason}
                          </p>
                        )}
                        {ver.changedFieldsFromPrevious.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {ver.changedFieldsFromPrevious.map((chg, idx) => (
                              <div
                                key={idx}
                                className="inline-flex items-center gap-2 rounded border border-info/25 bg-info-50 px-2 py-1 text-[11px] text-info-800"
                              >
                                <strong>{chg.fieldLabel}:</strong>
                                <span className="line-through opacity-75">{chg.previousValue}</span>
                                <span>→</span>
                                <span className="font-semibold">{chg.newValue}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Card>
        </TabsPrimitive.Content>

        <TabsPrimitive.Content value="audit">
          <Card>
            <CardHeader title="Trade Audit Timeline" />
            <div className="divide-y divide-border text-xs">
              {relatedAudits.length === 0 ? (
                <p className="p-4 text-mutedText">No audit events recorded specifically for this trade yet.</p>
              ) : (
                relatedAudits.map((ev) => (
                  <div key={ev.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                    <div>
                      <span className="font-mono font-semibold text-navy-800">{ev.action}</span>
                      <span className="mx-2 text-slate-300">•</span>
                      <span>{ev.summary}</span>
                      <span className="ml-2 text-mutedText">({ev.actorDisplayName})</span>
                    </div>
                    <span className="text-[11px] text-mutedText">{formatDateTimeIst(ev.timestamp)}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsPrimitive.Content>
      </TabsPrimitive.Root>

      <SlideDrawer
        open={Boolean(previewDoc)}
        onOpenChange={(open) => !open && setPreviewDocId(null)}
        title={previewDoc ? `Document Preview — ${previewDoc.fileName}` : 'Document Preview'}
      >
        {previewDoc && <DocumentPreviewPane document={previewDoc} />}
      </SlideDrawer>
    </div>
  );
};

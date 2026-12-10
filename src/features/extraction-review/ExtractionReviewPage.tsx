import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, Edit3, Flag, ShieldCheck } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { ConfidenceIndicator, StatusBadge } from '@/components/feedback/StatusBadge';
import { EmptyState, ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { DocumentPreviewPane } from '@/components/layout/DocumentPreviewPane';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card, CardHeader, Input, Select } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { tradeSureRepo } from '@/services/repositories';
import type { ExtractedTradeField } from '@/types/domain';

export const ExtractionReviewPage: React.FC = () => {
  const { docId } = useParams();
  const navigate = useNavigate();
  const { can } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: documents = [], isLoading: loadingDocs } = useQuery({
    queryKey: ['documents'],
    queryFn: () => tradeSureRepo.listDocuments(),
  });

  const activeDocId =
    docId ??
    documents.find((d) => d.processingStatus === 'NEEDS_MANUAL_REVIEW')?.id ??
    documents[0]?.id ??
    '';

  const activeDoc = documents.find((d) => d.id === activeDocId);

  const { data: fields = [], isLoading: loadingFields } = useQuery({
    queryKey: ['extractedFields', activeDocId],
    queryFn: () => tradeSureRepo.getExtractedFields(activeDocId),
    enabled: Boolean(activeDocId),
  });

  const [selectedField, setSelectedField] = useState<ExtractedTradeField | null>(null);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editReason, setEditReason] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedField(fields[0] ?? null);
    setEditingFieldId(null);
    setEditError(null);
  }, [activeDocId, fields]);

  const verifyMutation = useMutation({
    mutationFn: (payload: {
      fieldId: string;
      action: 'VERIFY' | 'CORRECT' | 'FLAG';
      correctedValue?: string;
      correctionReason?: string;
    }) => tradeSureRepo.verifyExtractedField(activeDocId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['extractedFields', activeDocId] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setEditingFieldId(null);
      setEditReason('');
      setEditError(null);
      toast({ title: 'Evidence Passport updated', variant: 'success' });
    },
    onError: (err) => {
      setEditError(err instanceof Error ? err.message : 'Unable to update field.');
    },
  });

  const approveDocMutation = useMutation({
    mutationFn: () => tradeSureRepo.approveDocumentExtraction(activeDocId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['extractedFields', activeDocId] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({
        title: `Extraction approved for ${activeDoc?.id}`,
        description: 'Document is ready for Trade Matching.',
        variant: 'success',
      });
    },
  });

  if (loadingDocs) return <TableSkeleton rows={6} cols={4} />;
  if (!activeDoc) {
    return (
      <EmptyState
        title="No documents available for extraction review"
        description="Upload a simulated broker confirmation in Document Center first."
        action={
          <Button variant="primary" onClick={() => navigate('/documents')}>
            Open Document Center
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Extraction Review & Trade Evidence Passport"
        description="Verify simulated extracted values against original source coordinates. Original extracted text is always preserved."
        badge={<StatusBadge status={activeDoc.processingStatus} />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Select document to review"
              value={activeDocId}
              onChange={(e) => navigate(`/extraction-review/${e.target.value}`)}
            >
              {documents.slice(0, 25).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} — {d.fileName} ({d.processingStatus})
                </option>
              ))}
            </Select>
            {can('extraction:verify') && (
              <Button
                variant="primary"
                onClick={() => approveDocMutation.mutate()}
                disabled={approveDocMutation.isPending}
              >
                <ShieldCheck className="h-3.5 w-3.5" /> Approve Extraction
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate('/matching')}>
              Go to Trade Matching <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        }
      />

      {editError && <ErrorBanner message={editError} />}

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Original Document Preview with Highlighting */}
        <div className="lg:col-span-6 h-[640px]">
          <DocumentPreviewPane
            document={activeDoc}
            highlightSnippet={selectedField?.evidence.originalExtractedText}
          />
        </div>

        {/* Right: Structured Extracted Fields + Evidence Passport */}
        <Card className="lg:col-span-6 flex flex-col max-h-[640px]">
          <CardHeader
            title={`Extracted Fields (${fields.length})`}
            subtitle="Select any row to highlight its source location on the left preview."
          />
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {loadingFields ? (
              <TableSkeleton rows={5} cols={3} />
            ) : fields.length === 0 ? (
              <EmptyState
                title="No extracted fields"
                description="This document failed processing or has no parsed fields."
              />
            ) : (
              fields.map((field) => {
                const ev = field.evidence;
                const isSelected = selectedField?.id === field.id;
                const isEditing = editingFieldId === field.id;
                const displayVal = field.humanCorrectedValue ?? field.normalizedValue;

                return (
                  <div
                    key={field.id}
                    onClick={() => setSelectedField(field)}
                    className={`cursor-pointer rounded-md border p-3 text-xs transition-colors ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50/35 ring-1 ring-teal-700/25'
                        : 'border-border bg-surface hover:bg-subtle'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-navy-800">{field.fieldLabel}</span>
                        <span className="ml-2 font-mono text-xs font-semibold text-teal-800">
                          {displayVal}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ConfidenceIndicator score={ev.confidenceScore} />
                        <StatusBadge status={ev.verificationStatus} />
                      </div>
                    </div>

                    <div className="mt-2 rounded bg-subtle px-2.5 py-1.5 text-[11px] text-mutedText">
                      <span className="font-semibold text-navy-800">{ev.locationReference}</span> •{' '}
                      <span className="font-mono">&ldquo;{ev.originalExtractedText}&rdquo;</span>
                      {field.humanCorrectedValue && (
                        <p className="mt-1 text-info-800">
                          Original preserved: {field.extractedValue} → Corrected:{' '}
                          {field.humanCorrectedValue} ({field.correctionReason})
                        </p>
                      )}
                    </div>

                    {can('extraction:verify') && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            verifyMutation.mutate({ fieldId: field.id, action: 'VERIFY' })
                          }
                        >
                          <Check className="h-3 w-3 text-teal-700" /> Verify
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingFieldId(field.id);
                            setEditValue(displayVal);
                            setEditError(null);
                          }}
                        >
                          <Edit3 className="h-3 w-3" /> Correct
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            verifyMutation.mutate({ fieldId: field.id, action: 'FLAG' })
                          }
                        >
                          <Flag className="h-3 w-3 text-warning" /> Flag
                        </Button>
                      </div>
                    )}

                    {isEditing && (
                      <div
                        className="mt-2.5 space-y-2 rounded border border-border bg-surface p-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          placeholder="Corrected value"
                        />
                        <Input
                          value={editReason}
                          onChange={(e) => setEditReason(e.target.value)}
                          placeholder="Mandatory audit reason for correction..."
                        />
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingFieldId(null)}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() =>
                              verifyMutation.mutate({
                                fieldId: field.id,
                                action: 'CORRECT',
                                correctedValue: editValue,
                                correctionReason: editReason,
                              })
                            }
                          >
                            Save Correction
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

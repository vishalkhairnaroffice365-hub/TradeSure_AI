import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, FileSearch, FileUp, RefreshCw, Search, Trash2, UploadCloud } from 'lucide-react';
import { useToast } from '@/app/providers/ToastProvider';
import { ConfidenceIndicator, StatusBadge } from '@/components/feedback/StatusBadge';
import { ErrorBanner, TableSkeleton } from '@/components/feedback/StatePanels';
import { DocumentPreviewPane } from '@/components/layout/DocumentPreviewPane';
import { PageHeader } from '@/components/layout/PageHeader';
import { FinancialDataTable } from '@/components/tables/FinancialDataTable';
import { Button, Input, ModalDialog, Select, SlideDrawer } from '@/components/ui/Primitives';
import { useAuth } from '@/features/auth/AuthContext';
import { formatDateTimeIst } from '@/lib/formatters';
import { tradeSureRepo } from '@/services/repositories';
import type { UploadDocumentInput } from '@/services/repositories/interfaces';
import type { DocumentFormat, DocumentRecord } from '@/types/domain';

const ALLOWED_EXTS = ['pdf', 'xlsx', 'csv', 'xml', 'eml', 'txt', 'fix', 'swift'];

function inferFormat(fileName: string): DocumentFormat {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? 'pdf';
  if (ext === 'xlsx') return 'XLSX';
  if (ext === 'csv') return 'CSV';
  if (ext === 'xml') return 'XML';
  if (ext === 'eml') return 'EML';
  if (ext === 'fix') return 'FIX';
  if (ext === 'swift') return 'SWIFT';
  if (ext === 'txt') return 'CHAT';
  return 'PDF';
}

export const DocumentCenterPage: React.FC = () => {
  const navigate = useNavigate();
  const { can } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [previewDoc, setPreviewDoc] = useState<DocumentRecord | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  // Upload dialog state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [presetScenario, setPresetScenario] =
    useState<UploadDocumentInput['presetScenario']>('RELIANCE_V2_FIXED');
  const [sourceChannel, setSourceChannel] =
    useState<DocumentRecord['sourceChannel']>('UPLOAD');
  const [counterpartyId, setCounterpartyId] = useState('CTP-001');
  const [linkedTradeId, setLinkedTradeId] = useState('TRD-2026-0104');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const { data: documents = [], isLoading, error, refetch } = useQuery({
    queryKey: ['documents'],
    queryFn: () => tradeSureRepo.listDocuments(),
  });
  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => tradeSureRepo.listUsers(),
  });
  const { data: counterparties = [] } = useQuery({
    queryKey: ['counterparties'],
    queryFn: () => tradeSureRepo.listCounterparties(),
  });
  const { data: trades = [] } = useQuery({
    queryKey: ['trades'],
    queryFn: () => tradeSureRepo.listTrades(),
  });
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => tradeSureRepo.getSettings(),
  });

  const userById = useMemo(
    () => Object.fromEntries(users.map((u) => [u.id, u.fullName])),
    [users],
  );

  const retryDoc = useMutation({
    mutationFn: (docId: string) => tradeSureRepo.retryDocumentProcessing(docId),
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({
        title: `Retried ${doc.id}`,
        description: 'Simulated extraction recovered and queued for manual review.',
        variant: 'success',
      });
    },
  });

  const handleDuplicate = useMutation({
    mutationFn: ({ docId, action }: { docId: string; action: 'LINK_AS_AMENDMENT' | 'DISCARD' }) =>
      tradeSureRepo.resolveDuplicateDocument(docId, action),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      toast({ title: 'Duplicate document resolved', variant: 'info' });
    },
  });

  const validateFiles = (files: FileList | null) => {
    setUploadError(null);
    if (!files || files.length === 0) return;
    const valid: File[] = [];
    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!ALLOWED_EXTS.includes(ext)) {
        setUploadError(`Unsupported file extension ".${ext}" on ${file.name}.`);
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        setUploadError(`${file.name} exceeds the 25 MB upload limit.`);
        return;
      }
      valid.push(file);
    }
    setSelectedFiles(valid);
  };

  const handleUploadSubmit = async () => {
    setUploadError(null);
    setUploadProgress(25);
    try {
      const itemsToUpload: UploadDocumentInput[] =
        selectedFiles.length > 0
          ? selectedFiles.map((f) => ({
              fileName: f.name,
              format: inferFormat(f.name),
              fileSizeBytes: f.size || 24500,
              sourceChannel,
              counterpartyId,
              linkedTradeId: linkedTradeId || undefined,
              presetScenario,
            }))
          : [
              {
                fileName:
                  presetScenario === 'RELIANCE_V2_FIXED'
                    ? 'Kotak_RELIANCE_v2_AMENDED.pdf'
                    : presetScenario === 'LOW_CONFIDENCE_SCAN'
                      ? 'Axis_SCAN_LOWCONF.pdf'
                      : presetScenario === 'DUPLICATE_CONFIRMATION'
                        ? 'Kotak_Reliance_v1.pdf'
                        : presetScenario === 'CORRUPT_FAIL'
                          ? 'Corrupt_Confirmation.pdf'
                          : 'TCS_FIX_Execution.fix',
                format: presetScenario === 'CLEAN_TCS_FIX' ? 'FIX' : 'PDF',
                fileSizeBytes: 54200,
                sourceChannel,
                counterpartyId,
                linkedTradeId: linkedTradeId || undefined,
                presetScenario,
              },
            ];

      setUploadProgress(65);
      let lastDoc: DocumentRecord | null = null;
      for (const item of itemsToUpload) {
        lastDoc = await tradeSureRepo.uploadDocument(item);
      }
      setUploadProgress(100);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['versions'] });
      queryClient.invalidateQueries({ queryKey: ['auditEvents'] });
      setUploadOpen(false);
      setSelectedFiles([]);
      setUploadProgress(0);
      toast({
        title: `Simulated extraction completed (${itemsToUpload.length} doc)`,
        description: lastDoc
          ? `${lastDoc.id} (${lastDoc.processingStatus.replace(/_/g, ' ')}) ready in Extraction Review.`
          : undefined,
        variant: lastDoc?.processingStatus === 'PROCESSING_FAILED' ? 'error' : 'success',
      });
    } catch (err) {
      setUploadProgress(0);
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (formatFilter !== 'ALL' && d.format !== formatFilter) return false;
      if (statusFilter !== 'ALL' && d.processingStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        d.id.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        (d.brokerRef ?? '').toLowerCase().includes(q) ||
        (d.linkedTradeId ?? '').toLowerCase().includes(q)
      );
    });
  }, [documents, search, formatFilter, statusFilter]);

  const columns = useMemo<ColumnDef<DocumentRecord, unknown>[]>(
    () => [
      {
        accessorKey: 'fileName',
        header: 'Document',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-navy-800">{row.original.fileName}</p>
            <p className="font-mono text-[10px] text-mutedText">
              {row.original.id} • Ref: {row.original.brokerRef ?? '—'}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'format',
        header: 'Type / Source',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <span className="rounded border border-border bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold">
              {row.original.format}
            </span>
            <span className="text-[11px] text-mutedText">{row.original.sourceChannel}</span>
          </div>
        ),
      },
      {
        accessorKey: 'versionNumber',
        header: 'Ver',
        cell: ({ row }) => <span className="font-mono">v{row.original.versionNumber}</span>,
      },
      {
        accessorKey: 'linkedTradeId',
        header: 'Linked Trade',
        cell: ({ row }) =>
          row.original.linkedTradeId ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/trades/${row.original.linkedTradeId}`);
              }}
              className="font-mono text-xs font-medium text-teal-700 hover:underline"
            >
              {row.original.linkedTradeId}
            </button>
          ) : (
            <span className="text-mutedText">Unlinked</span>
          ),
      },
      {
        accessorKey: 'overallConfidence',
        header: 'Confidence',
        cell: ({ row }) => <ConfidenceIndicator score={row.original.overallConfidence} />,
      },
      {
        accessorKey: 'processingStatus',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.processingStatus} />,
      },
      {
        accessorKey: 'uploadedByUserId',
        header: 'Uploaded By',
        cell: ({ row }) => (
          <div>
            <p>{userById[row.original.uploadedByUserId] ?? row.original.uploadedByUserId}</p>
            <p className="text-[10px] text-mutedText">
              {formatDateTimeIst(row.original.uploadedAt)}
            </p>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button size="sm" variant="outline" onClick={() => setPreviewDoc(row.original)}>
              <Eye className="h-3 w-3" /> Preview
            </Button>
            {row.original.processingStatus === 'PROCESSING_FAILED' ? (
              can('document:upload') && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => retryDoc.mutate(row.original.id)}
                >
                  <RefreshCw className="h-3 w-3" /> Retry
                </Button>
              )
            ) : row.original.processingStatus === 'DUPLICATE_SUSPECTED' ? (
              can('document:upload') && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    handleDuplicate.mutate({ docId: row.original.id, action: 'DISCARD' })
                  }
                >
                  <Trash2 className="h-3 w-3" /> Discard
                </Button>
              )
            ) : (
              <Button
                size="sm"
                variant="primary"
                onClick={() => navigate(`/extraction-review/${row.original.id}`)}
              >
                <FileSearch className="h-3 w-3" /> Review
              </Button>
            )}
          </div>
        ),
      },
    ],
    [can, handleDuplicate, navigate, retryDoc, userById],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Document Center"
        description="Multi-format broker confirmations (PDF, XLSX, CSV, FIX, SWIFT, XML, Email, Chat) with simulated extraction tracking."
        actions={
          can('document:upload') && (
            <Button variant="primary" onClick={() => setUploadOpen(true)}>
              <FileUp className="h-3.5 w-3.5" /> Upload Broker Confirmation
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-mutedText" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Doc ID, File Name, Broker Ref, Trade ID..."
            className="pl-8"
          />
        </div>
        <Select value={formatFilter} onChange={(e) => setFormatFilter(e.target.value)}>
          <option value="ALL">All Formats</option>
          {['PDF', 'XLSX', 'CSV', 'FIX', 'SWIFT', 'XML', 'EML', 'CHAT'].map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Processing Statuses</option>
          <option value="EXTRACTED_VERIFIED">Verified</option>
          <option value="NEEDS_MANUAL_REVIEW">Needs Review</option>
          <option value="DUPLICATE_SUSPECTED">Duplicate Suspected</option>
          <option value="PROCESSING_FAILED">Processing Failed</option>
        </Select>
      </div>

      {error ? (
        <ErrorBanner message="Failed to load documents." onRetry={() => refetch()} />
      ) : isLoading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : (
        <FinancialDataTable
          data={filtered}
          columns={columns}
          density={settings?.tableDensity ?? 'BALANCED'}
          onRowClick={(doc) => setPreviewDoc(doc)}
        />
      )}

      {/* Upload Confirmation Modal (Screen 6) */}
      <ModalDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        title="Upload Broker Confirmation (Simulated Processing)"
        description="Files stay strictly inside your local browser session. Simulated extraction generates traceable Trade Evidence Passports."
      >
        <div className="space-y-4 text-xs">
          {uploadError && <ErrorBanner title="Validation Error" message={uploadError} />}

          <label
            htmlFor="doc-file-input"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              validateFiles(e.dataTransfer.files);
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-border bg-subtle p-6 text-center hover:border-teal-700"
          >
            <UploadCloud className="mb-2 h-7 w-7 text-teal-700" />
            <p className="font-semibold text-navy-800">
              Drag & drop local files or click to browse
            </p>
            <p className="mt-1 text-[11px] text-mutedText">
              Supported: .pdf, .xlsx, .csv, .xml, .eml, .fix, .swift, .txt (Max 25 MB)
            </p>
            <input
              id="doc-file-input"
              type="file"
              multiple
              className="hidden"
              onChange={(e) => validateFiles(e.target.files)}
            />
          </label>

          {selectedFiles.length > 0 && (
            <div className="rounded border border-teal-700/30 bg-teal-50/40 p-2.5">
              <p className="font-semibold text-teal-800">
                Selected Local Files ({selectedFiles.length}):
              </p>
              <ul className="mt-1 list-disc pl-4 text-navy-800">
                {selectedFiles.map((f) => (
                  <li key={f.name}>{f.name}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-navy-800">
                Simulated Sample Scenario
              </label>
              <Select
                value={presetScenario}
                onChange={(e) =>
                  setPresetScenario(e.target.value as UploadDocumentInput['presetScenario'])
                }
                className="w-full"
              >
                <option value="RELIANCE_V2_FIXED">
                  Reliance v2 Amended PDF (Corrects INR 1,505 → 1,500)
                </option>
                <option value="LOW_CONFIDENCE_SCAN">Low-Confidence OCR Scan (64% Price)</option>
                <option value="DUPLICATE_CONFIRMATION">Duplicate Confirmation Detection</option>
                <option value="CLEAN_TCS_FIX">Clean TCS FIX Confirmation</option>
                <option value="CORRUPT_FAIL">Simulated Corrupt PDF Failure</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-800">Source Channel</label>
              <Select
                value={sourceChannel}
                onChange={(e) =>
                  setSourceChannel(e.target.value as DocumentRecord['sourceChannel'])
                }
                className="w-full"
              >
                <option value="UPLOAD">Manual Upload</option>
                <option value="EMAIL_SIM">Broker Email (Sim)</option>
                <option value="FIX_SIM">FIX Drop-Copy (Sim)</option>
                <option value="SWIFT_SIM">SWIFT MT515 (Sim)</option>
                <option value="CHAT_SIM">Desk Chat Export (Sim)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-800">Counterparty</label>
              <Select
                value={counterpartyId}
                onChange={(e) => setCounterpartyId(e.target.value)}
                className="w-full"
              >
                {counterparties.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.legalName}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-navy-800">Link to OMS Trade</label>
              <Select
                value={linkedTradeId}
                onChange={(e) => setLinkedTradeId(e.target.value)}
                className="w-full"
              >
                <option value="">Auto-detect / Unlinked</option>
                {trades.slice(0, 20).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} — {t.symbol} ({t.quantity} @ INR {t.price.decimal})
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {uploadProgress > 0 && (
            <div className="space-y-1">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full bg-teal-700 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-[11px] text-mutedText">
                Simulating upload, SHA-256 check, and Trade Evidence Passport extraction...
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleUploadSubmit} disabled={uploadProgress > 0}>
              <FileUp className="h-3.5 w-3.5" /> Process Confirmation
            </Button>
          </div>
        </div>
      </ModalDialog>

      {/* Document Preview Slide-Over Drawer (Screen 7) */}
      <SlideDrawer
        open={Boolean(previewDoc)}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
        title={previewDoc ? `Document Preview — ${previewDoc.fileName}` : 'Document Preview'}
        description={previewDoc ? `${previewDoc.id} • ${previewDoc.format} • v${previewDoc.versionNumber}` : undefined}
      >
        {previewDoc && (
          <div className="flex h-full flex-col gap-3">
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  const id = previewDoc.id;
                  setPreviewDoc(null);
                  navigate(`/extraction-review/${id}`);
                }}
              >
                <FileSearch className="h-3.5 w-3.5" /> Open Extraction Review
              </Button>
            </div>
            <div className="flex-1 min-h-[420px]">
              <DocumentPreviewPane document={previewDoc} />
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
};

import React, { useState } from 'react';
import { FileCode2, FileSpreadsheet, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import { StatusBadge } from '@/components/feedback/StatusBadge';
import { Button } from '@/components/ui/Primitives';
import { formatBytes, formatDateTimeIst } from '@/lib/formatters';
import type { DocumentRecord } from '@/types/domain';

interface DocumentPreviewPaneProps {
  document: DocumentRecord;
  highlightSnippet?: string;
}

export const DocumentPreviewPane: React.FC<DocumentPreviewPaneProps> = ({
  document,
  highlightSnippet,
}) => {
  const [zoomPct, setZoomPct] = useState(100);
  const [page, setPage] = useState(1);

  const lines = document.previewContent.split('\n');
  const isTabular = document.format === 'CSV' || document.format === 'XLSX';

  const Icon = isTabular
    ? FileSpreadsheet
    : document.format === 'FIX' || document.format === 'XML' || document.format === 'SWIFT'
      ? FileCode2
      : FileText;

  return (
    <div className="flex h-full flex-col rounded-md border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-subtle px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="h-4 w-4 shrink-0 text-teal-700" />
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-navy-800">{document.fileName}</p>
            <p className="text-[10px] text-mutedText">
              {document.id} • {document.format} • v{document.versionNumber} •{' '}
              {formatBytes(document.fileSizeBytes)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <StatusBadge status={document.processingStatus} />
          <Button
            size="sm"
            variant="outline"
            aria-label="Zoom out"
            onClick={() => setZoomPct((z) => Math.max(80, z - 10))}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="w-10 text-center text-[11px] font-medium tabular-nums">{zoomPct}%</span>
          <Button
            size="sm"
            variant="outline"
            aria-label="Zoom in"
            onClick={() => setZoomPct((z) => Math.min(140, z + 10))}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-border bg-surface px-3 py-1.5 text-[11px] text-mutedText">
        <span>
          Source: {document.sourceChannel} • Uploaded {formatDateTimeIst(document.uploadedAt)}
        </span>
        <div className="flex items-center gap-2">
          <span>Page {page} of 1</span>
          <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage(1)}>
            Prev
          </Button>
          <Button size="sm" variant="ghost" disabled>
            Next
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-slate-100/70 p-4">
        {document.processingStatus === 'PROCESSING_FAILED' ? (
          <div className="rounded border border-critical/30 bg-critical-50 p-4 text-xs text-critical-800">
            <p className="font-semibold">Simulated Document Preview Unavailable</p>
            <p className="mt-1">{document.errorMessage ?? 'Unable to render corrupted sample file.'}</p>
          </div>
        ) : (
          <div
            className="mx-auto max-w-2xl rounded border border-border bg-surface p-5 shadow-sm transition-transform origin-top"
            style={{ fontSize: `${Math.round((12 * zoomPct) / 100)}px` }}
          >
            {isTabular && lines.length >= 2 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-border text-[11px] font-mono">
                  <thead>
                    <tr className="bg-subtle">
                      {lines[0].split(',').map((h, i) => (
                        <th key={i} className="border border-border px-2 py-1 text-left font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lines.slice(1).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.split(',').map((cell, cIdx) => {
                          const cleanCell = cell.replace(/^"|"$/g, '');
                          const isHighlighted =
                            highlightSnippet &&
                            highlightSnippet.toLowerCase().includes(cleanCell.toLowerCase()) &&
                            cleanCell.length > 2;
                          return (
                            <td
                              key={cIdx}
                              className={`border border-border px-2 py-1 ${
                                isHighlighted
                                  ? 'bg-warning-50 font-semibold text-warning-800 ring-1 ring-inset ring-warning'
                                  : ''
                              }`}
                            >
                              {cleanCell}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="space-y-1 font-mono leading-relaxed text-navy-800">
                {lines.map((line, idx) => {
                  const isHighlighted =
                    Boolean(highlightSnippet) &&
                    line.toLowerCase().includes(
                      highlightSnippet!.replace(/^[^:]+:\s*/, '').toLowerCase(),
                    );
                  return (
                    <div
                      key={idx}
                      className={`flex gap-3 rounded px-1.5 py-0.5 ${
                        isHighlighted
                          ? 'border border-dashed border-warning bg-warning-50 font-semibold text-navy-900'
                          : ''
                      }`}
                    >
                      <span className="w-6 shrink-0 select-none text-right text-[10px] text-slate-400">
                        {idx + 1}
                      </span>
                      <span className="whitespace-pre-wrap break-all">{line || ' '}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

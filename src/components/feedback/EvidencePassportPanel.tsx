import React from 'react';
import { FileCheck2, MapPin, ShieldCheck } from 'lucide-react';
import { ConfidenceIndicator, StatusBadge } from '@/components/feedback/StatusBadge';
import { formatDateTimeIst } from '@/lib/formatters';
import type { ExtractedTradeField } from '@/types/domain';

interface EvidencePassportPanelProps {
  fields: ExtractedTradeField[];
  selectedFieldId?: string;
  onSelectField?: (field: ExtractedTradeField) => void;
}

export const EvidencePassportPanel: React.FC<EvidencePassportPanelProps> = ({
  fields,
  selectedFieldId,
  onSelectField,
}) => {
  if (fields.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-4 text-xs text-mutedText">
        No Trade Evidence Passport records linked to this item yet.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {fields.map((field) => {
        const isSelected = field.id === selectedFieldId;
        const ev = field.evidence;
        return (
          <button
            key={field.id}
            type="button"
            onClick={() => onSelectField?.(field)}
            className={`w-full rounded-md border p-3 text-left transition-colors ${
              isSelected
                ? 'border-teal-700 bg-teal-50/40 ring-1 ring-teal-700/30'
                : 'border-border bg-surface hover:bg-subtle'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-3.5 w-3.5 text-teal-700" />
                <span className="text-xs font-semibold text-navy-800">{field.fieldLabel}</span>
                <span className="font-mono text-[11px] text-navy-800">
                  {field.humanCorrectedValue ?? field.normalizedValue}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ConfidenceIndicator score={ev.confidenceScore} />
                <StatusBadge status={ev.verificationStatus} />
              </div>
            </div>

            <div className="mt-2 grid gap-1.5 rounded bg-subtle p-2 text-[11px] text-mutedText sm:grid-cols-2">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3 shrink-0 text-teal-700" />
                <span>
                  <strong className="text-navy-800">{ev.documentRef}</strong> • {ev.locationReference}
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:justify-end">
                <ShieldCheck className="h-3 w-3 shrink-0 text-navy-800" />
                <span>
                  {ev.extractionVersion}
                  {ev.verifiedByName ? ` • Verified by ${ev.verifiedByName}` : ' • Unverified'}
                </span>
              </div>
              <div className="sm:col-span-2 font-mono text-[11px] text-navy-800">
                Source Text: &ldquo;{ev.originalExtractedText}&rdquo;
              </div>
              {field.humanCorrectedValue && (
                <div className="sm:col-span-2 text-[11px] text-info-800">
                  Human Override: {field.extractedValue} → {field.humanCorrectedValue} (Reason:{' '}
                  {field.correctionReason})
                </div>
              )}
              {ev.verifiedAt && (
                <div className="sm:col-span-2 text-[10px] text-mutedText">
                  Verified At: {formatDateTimeIst(ev.verifiedAt)}
                </div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};

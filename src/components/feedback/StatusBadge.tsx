import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  XCircle,
} from 'lucide-react';
import { getStatusMeta, type StatusTone } from '@/constants/statuses';
import { cn } from '@/lib/formatters';

const TONE_STYLES: Record<StatusTone, string> = {
  success: 'bg-teal-50 text-teal-800 border-teal-700/25',
  warning: 'bg-warning-50 text-warning-800 border-warning/30',
  critical: 'bg-critical-50 text-critical-800 border-critical/30',
  info: 'bg-info-50 text-info-800 border-info/25',
  neutral: 'bg-slate-100 text-slate-700 border-slate-300',
};

const TONE_ICONS: Record<StatusTone, React.ComponentType<{ className?: string }>> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  critical: XCircle,
  info: Info,
  neutral: Clock,
};

interface StatusBadgeProps {
  status: string;
  labelOverride?: string;
  className?: string;
}

/**
 * Accessible status badge: always pairs semantic color with an icon and text label.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  labelOverride,
  className,
}) => {
  const meta = getStatusMeta(status);
  const Icon = TONE_ICONS[meta.tone];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        TONE_STYLES[meta.tone],
        className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{labelOverride ?? meta.label}</span>
    </span>
  );
};

export const ConfidenceIndicator: React.FC<{ score: number }> = ({ score }) => {
  const tone: StatusTone =
    score >= 90 ? 'success' : score >= 80 ? 'info' : score >= 60 ? 'warning' : 'critical';
  const barColor =
    tone === 'success'
      ? 'bg-teal-700'
      : tone === 'info'
        ? 'bg-info'
        : tone === 'warning'
          ? 'bg-warning'
          : 'bg-critical';

  return (
    <div className="inline-flex items-center gap-2 tabular-nums">
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
        <div className={cn('h-full rounded-full', barColor)} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-medium text-navy-800">{score}%</span>
    </div>
  );
};

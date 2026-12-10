import React from 'react';
import { AlertCircle, CheckCircle2, Inbox, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/formatters';

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse rounded bg-slate-200/80', className)} aria-hidden="true" />
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 6,
}) => (
  <div className="rounded-md border border-border bg-surface p-4">
    <div className="space-y-2.5">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((__, cIdx) => (
            <SkeletonBlock key={cIdx} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  </div>
);

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border bg-surface px-6 py-10 text-center">
    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-mutedText">
      <Inbox className="h-5 w-5" aria-hidden="true" />
    </div>
    <h3 className="text-sm font-semibold text-navy-800">{title}</h3>
    <p className="mt-1 max-w-md text-xs text-mutedText">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  title = 'Operation Failed',
  message,
  onRetry,
}) => (
  <div
    role="alert"
    className="flex items-start justify-between gap-3 rounded-md border border-critical/30 bg-critical-50 px-4 py-3 text-xs text-critical-800"
  >
    <div className="flex items-start gap-2.5">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-critical" aria-hidden="true" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded border border-critical/40 bg-white px-2.5 py-1 font-medium text-critical-800 hover:bg-critical-50"
      >
        Retry
      </button>
    )}
  </div>
);

export const SuccessBanner: React.FC<{ message: string }> = ({ message }) => (
  <div
    role="status"
    className="flex items-center gap-2 rounded-md border border-teal-700/30 bg-teal-50 px-3.5 py-2.5 text-xs font-medium text-teal-800"
  >
    <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
    <span>{message}</span>
  </div>
);

export const PermissionDeniedPanel: React.FC<{
  requiredRole?: string;
  onBack?: () => void;
}> = ({ requiredRole, onBack }) => (
  <div className="mx-auto mt-10 max-w-lg rounded-md border border-border bg-surface p-6 text-center">
    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-warning-50 text-warning-800">
      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
    </div>
    <h2 className="text-base font-semibold text-navy-800">Access Restricted (Simulated RBAC)</h2>
    <p className="mt-1.5 text-xs text-mutedText">
      Your active simulated demo role does not permit access to this screen or action.
      {requiredRole ? ` Required role: ${requiredRole}.` : ''}
    </p>
    {onBack && (
      <button
        type="button"
        onClick={onBack}
        className="mt-4 rounded border border-border bg-navy-800 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-navy-700"
      >
        Return to Dashboard
      </button>
    )}
  </div>
);

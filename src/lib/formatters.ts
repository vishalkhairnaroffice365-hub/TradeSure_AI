import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(
  isoDate: string,
  format: 'YYYY-MM-DD' | 'DD-MMM-YYYY' = 'DD-MMM-YYYY',
): string {
  if (!isoDate) return '—';
  const datePart = isoDate.slice(0, 10);
  if (format === 'YYYY-MM-DD') return datePart;
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeIst(isoTimestamp: string): string {
  if (!isoTimestamp) return '—';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }) + ' IST';
}

export function formatInteger(value: number): string {
  return Math.round(value).toLocaleString('en-IN');
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'TS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatHoursRemaining(hours: number): string {
  if (hours < 0) {
    const absH = Math.abs(hours);
    return `Overdue ${absH.toFixed(1)}h`;
  }
  const wholeH = Math.floor(hours);
  const mins = Math.round((hours - wholeH) * 60);
  return `${String(wholeH).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

export type StatusTone = 'success' | 'warning' | 'critical' | 'info' | 'neutral';

export interface StatusMeta {
  label: string;
  tone: StatusTone;
}

export const STATUS_META: Record<string, StatusMeta> = {
  // Match statuses
  PENDING: { label: 'Pending', tone: 'neutral' },
  MATCHED: { label: 'Matched', tone: 'success' },
  CLEAN_MATCH: { label: 'Clean Match', tone: 'success' },
  MATCHED_WITHIN_TOLERANCE: { label: 'Within Tolerance', tone: 'info' },
  MISMATCHED: { label: 'Mismatch', tone: 'critical' },
  FIELD_MISMATCH: { label: 'Field Mismatch', tone: 'critical' },
  AMBIGUOUS: { label: 'Ambiguous', tone: 'warning' },
  AMBIGUOUS_CANDIDATES: { label: 'Ambiguous Candidates', tone: 'warning' },
  UNMATCHED_NO_DOC: { label: 'Missing Confirmation', tone: 'warning' },
  MISSING_CONFIRMATION: { label: 'Missing Confirmation', tone: 'warning' },
  UNMATCHED_NO_OMS: { label: 'Missing OMS Record', tone: 'critical' },
  MISSING_OMS_RECORD: { label: 'Missing OMS Record', tone: 'critical' },
  DUPLICATE_CONFIRMATION: { label: 'Duplicate', tone: 'warning' },

  // Settlement statuses
  SETTLEMENT_READY: { label: 'Settlement Ready', tone: 'success' },
  PENDING_REVIEW: { label: 'Pending Review', tone: 'warning' },
  SSI_MISMATCH: { label: 'SSI Mismatch', tone: 'critical' },
  BLOCKED_EXCEPTION: { label: 'Blocked', tone: 'critical' },
  MISSING_SSI: { label: 'Missing SSI', tone: 'warning' },
  MISSING_APPROVED_SSI: { label: 'Missing Approved SSI', tone: 'warning' },
  HOLD: { label: 'On Hold', tone: 'critical' },

  // Document processing statuses
  UPLOADED: { label: 'Uploaded', tone: 'info' },
  PROCESSING: { label: 'Processing', tone: 'info' },
  NEEDS_MANUAL_REVIEW: { label: 'Needs Review', tone: 'warning' },
  EXTRACTED_VERIFIED: { label: 'Verified', tone: 'success' },
  DUPLICATE_SUSPECTED: { label: 'Duplicate Suspected', tone: 'warning' },
  PROCESSING_FAILED: { label: 'Processing Failed', tone: 'critical' },

  // Evidence verification
  UNVERIFIED: { label: 'Unverified', tone: 'neutral' },
  VERIFIED: { label: 'Verified', tone: 'success' },
  CORRECTED_BY_HUMAN: { label: 'Corrected', tone: 'info' },
  LOW_CONFIDENCE_FLAGGED: { label: 'Low Confidence', tone: 'warning' },

  // Exception statuses
  OPEN: { label: 'Open', tone: 'warning' },
  IN_INVESTIGATION: { label: 'Investigating', tone: 'info' },
  PENDING_BROKER_REPLY: { label: 'Awaiting Broker', tone: 'info' },
  PENDING_APPROVAL: { label: 'Pending Approval', tone: 'warning' },
  CHANGES_REQUESTED: { label: 'Changes Requested', tone: 'critical' },
  RESOLVED: { label: 'Resolved', tone: 'success' },
  ESCALATED_OVERDUE: { label: 'Overdue Escalation', tone: 'critical' },

  // Priorities
  CRITICAL: { label: 'Critical', tone: 'critical' },
  HIGH: { label: 'High', tone: 'warning' },
  MEDIUM: { label: 'Medium', tone: 'info' },
  LOW: { label: 'Low', tone: 'neutral' },

  // Approval & version statuses
  APPROVED: { label: 'Approved', tone: 'success' },
  AUTHORITATIVE_APPROVED: { label: 'Authoritative', tone: 'success' },
  SUPERSEDED: { label: 'Superseded', tone: 'neutral' },
  REJECTED: { label: 'Rejected', tone: 'critical' },
  CLARIFICATION_REQUESTED: { label: 'Clarification Req.', tone: 'warning' },
  ACTIVE: { label: 'Active', tone: 'success' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
  DRAFT: { label: 'Draft', tone: 'info' },
  EXPIRED: { label: 'Expired', tone: 'critical' },
};

export function getStatusMeta(status: string): StatusMeta {
  return STATUS_META[status] ?? { label: status.replace(/_/g, ' '), tone: 'neutral' };
}

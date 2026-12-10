export type UserRole = 'ANALYST' | 'SUPERVISOR' | 'ADMIN' | 'AUDITOR';

export interface MoneyAmount {
  currency: 'INR';
  amountPaise: number;
  decimal: string;
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  marketSegment: 'INDIAN_CASH_EQUITY';
  defaultSettlementCycle: 'T+1';
  cutoffTimeIst: string;
  isSimulatedDemo: true;
}

export interface User {
  id: string;
  organizationId: string;
  fullName: string;
  email: string;
  role: UserRole;
  title: string;
  desk: string;
  status: 'ACTIVE' | 'INACTIVE';
  isSimulatedDemoUser: true;
  lastLoginAt: string;
}

export interface TradeBatch {
  id: string;
  organizationId: string;
  batchCode: string;
  tradeDate: string;
  sourceSystem: 'INTERNAL_OMS_SIM';
  tradeCount: number;
  importedAt: string;
  status: 'IMPORTED' | 'MATCHED_PARTIAL' | 'MATCHED_COMPLETE';
}

export type TradeMatchStatus =
  | 'PENDING'
  | 'MATCHED'
  | 'MATCHED_WITHIN_TOLERANCE'
  | 'MISMATCHED'
  | 'AMBIGUOUS'
  | 'UNMATCHED_NO_DOC'
  | 'UNMATCHED_NO_OMS';

export type TradeSettlementStatus =
  | 'PENDING'
  | 'SETTLEMENT_READY'
  | 'SSI_MISMATCH'
  | 'BLOCKED_EXCEPTION'
  | 'MISSING_SSI'
  | 'HOLD';

export interface Trade {
  id: string;
  organizationId: string;
  batchId: string;
  omsOrderRef: string;
  brokerRef?: string;
  tradeDate: string;
  settlementDate: string;
  exchange: 'NSE' | 'BSE';
  symbol: string;
  instrumentName: string;
  isin: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: MoneyAmount;
  grossValue: MoneyAmount;
  netValue: MoneyAmount;
  counterpartyId: string;
  internalSsiId: string;
  activeConfirmationVersionId?: string;
  matchStatus: TradeMatchStatus;
  settlementStatus: TradeSettlementStatus;
  isSimulatedDemoRecord: true;
}

export type DocumentFormat = 'PDF' | 'XLSX' | 'CSV' | 'EML' | 'CHAT' | 'FIX' | 'SWIFT' | 'XML';

export type DocumentProcessingStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'NEEDS_MANUAL_REVIEW'
  | 'EXTRACTED_VERIFIED'
  | 'DUPLICATE_SUSPECTED'
  | 'PROCESSING_FAILED';

export interface DocumentRecord {
  id: string;
  organizationId: string;
  fileName: string;
  format: DocumentFormat;
  sourceChannel: 'UPLOAD' | 'EMAIL_SIM' | 'CHAT_SIM' | 'FIX_SIM' | 'SWIFT_SIM';
  fileHashSha256: string;
  fileSizeBytes: number;
  counterpartyId?: string;
  linkedTradeId?: string;
  brokerRef?: string;
  versionNumber: number;
  processingStatus: DocumentProcessingStatus;
  overallConfidence: number;
  errorMessage?: string;
  previewContent: string;
  uploadedByUserId: string;
  uploadedAt: string;
}

export interface TradeEvidence {
  id: string;
  documentId: string;
  documentRef: string;
  locationReference: string;
  originalExtractedText: string;
  confidenceScore: number;
  extractionVersion: string;
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'CORRECTED_BY_HUMAN' | 'LOW_CONFIDENCE_FLAGGED';
  verifiedByName?: string;
  verifiedAt?: string;
}

export type ExtractedFieldKey =
  | 'instrumentName'
  | 'isin'
  | 'side'
  | 'quantity'
  | 'price'
  | 'tradeDate'
  | 'settlementDate'
  | 'counterparty'
  | 'brokerRef'
  | 'dpId'
  | 'clientId';

export interface ExtractedTradeField {
  id: string;
  documentId: string;
  fieldKey: ExtractedFieldKey;
  fieldLabel: string;
  extractedValue: string;
  normalizedValue: string;
  humanCorrectedValue?: string;
  correctionReason?: string;
  evidence: TradeEvidence;
}

export interface ConfirmationVersion {
  id: string;
  tradeId: string;
  documentId: string;
  versionNumber: number;
  receivedAt: string;
  amendmentReason?: string;
  changedFieldsFromPrevious: Array<{
    fieldLabel: string;
    previousValue: string;
    newValue: string;
  }>;
  extractedSnapshot: {
    priceDecimal: string;
    quantity: number;
    settlementDate: string;
    dpId: string;
    clientId: string;
    brokerRef: string;
  };
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  approvalStatus: 'PENDING_REVIEW' | 'AUTHORITATIVE_APPROVED' | 'SUPERSEDED' | 'REJECTED';
  isAuthoritative: boolean;
}

export interface FieldComparison {
  fieldKey: string;
  fieldLabel: string;
  internalOmsValue: string;
  brokerConfirmationValue: string;
  varianceDisplay?: string;
  variancePaise?: number;
  toleranceRuleApplied: string;
  status: 'MATCH' | 'MISMATCH' | 'WITHIN_TOLERANCE' | 'MISSING';
  evidenceId?: string;
  evidenceRef?: string;
  verificationStatus?: TradeEvidence['verificationStatus'];
}

export type MatchingOutcome =
  | 'CLEAN_MATCH'
  | 'MATCHED_WITHIN_TOLERANCE'
  | 'FIELD_MISMATCH'
  | 'AMBIGUOUS_CANDIDATES'
  | 'MISSING_CONFIRMATION'
  | 'MISSING_OMS_RECORD'
  | 'DUPLICATE_CONFIRMATION';

export interface MatchingRun {
  id: string;
  batchId: string;
  batchCode: string;
  executedByUserId: string;
  executedByName: string;
  executedAt: string;
  totalEvaluated: number;
  matchedCount: number;
  toleranceMatchedCount: number;
  mismatchedCount: number;
  unmatchedCount: number;
  duplicateCount: number;
  ambiguousCount: number;
  status: 'COMPLETED' | 'COMPLETED_WITH_BREAKS';
}

export interface MatchingResult {
  id: string;
  runId: string;
  tradeId?: string;
  documentId?: string;
  confirmationVersionId?: string;
  outcome: MatchingOutcome;
  candidateScore?: number;
  candidateTradeIds?: string[];
  comparisons: FieldComparison[];
  grossDiscrepancyPaise: number;
  evaluatedAt: string;
}

export interface Counterparty {
  id: string;
  organizationId: string;
  code: string;
  legalName: string;
  counterpartyType: 'INSTITUTIONAL_BROKER' | 'CLEARING_MEMBER' | 'CUSTODIAN';
  sebiMemberRef: string;
  riskTier: 'LOW' | 'MEDIUM' | 'HIGH';
  opsContactName: string;
  opsContactEmail: string;
  opsPhone: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface SettlementInstruction {
  id: string;
  counterpartyId: string;
  marketSegment: 'NSE_EQUITY' | 'BSE_EQUITY';
  currency: 'INR';
  depository: 'NSDL' | 'CDSL';
  settlementLocation: string;
  dpIdMasked: string;
  clientIdMasked: string;
  custodianBic: string;
  clearingMemberId: string;
  settlementMode: 'DVP';
  effectiveFrom: string;
  version: number;
  verificationStatus: 'VERIFIED' | 'PENDING_REVIEW';
  approvalStatus: 'APPROVED' | 'DRAFT' | 'EXPIRED';
}

export interface SettlementReadinessResult {
  id: string;
  tradeId: string;
  approvedSsiId?: string;
  threeWayStatus:
    | 'SETTLEMENT_READY'
    | 'PENDING_REVIEW'
    | 'SSI_MISMATCH'
    | 'BLOCKED_EXCEPTION'
    | 'MISSING_APPROVED_SSI';
  brokerVsApprovedMatched: boolean;
  omsVsApprovedMatched: boolean;
  mismatchedAttributes: string[];
  reasons: string[];
  checkedAt: string;
}

export type ExceptionType =
  | 'PRICE_MISMATCH'
  | 'QUANTITY_MISMATCH'
  | 'SETTLEMENT_DATE_MISMATCH'
  | 'COUNTERPARTY_MISMATCH'
  | 'SSI_MISMATCH'
  | 'MISSING_CONFIRMATION'
  | 'MISSING_OMS_RECORD'
  | 'DUPLICATE_CONFIRMATION'
  | 'AMBIGUOUS_MATCH'
  | 'LOW_CONFIDENCE_EXTRACTION';

export type ExceptionStatus =
  | 'OPEN'
  | 'IN_INVESTIGATION'
  | 'PENDING_BROKER_REPLY'
  | 'PENDING_APPROVAL'
  | 'CHANGES_REQUESTED'
  | 'RESOLVED'
  | 'ESCALATED_OVERDUE';

export type PriorityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface RiskAssessment {
  priorityLevel: PriorityLevel;
  priorityScore: number;
  financialExposure: MoneyAmount;
  hoursToSettlementCutoff: number;
  isOverdue: boolean;
  counterpartyRiskWeight: number;
  scoringBreakdown: {
    exposurePoints: number;
    deadlinePoints: number;
    counterpartyPoints: number;
    severityPoints: number;
    agePoints: number;
  };
}

export type CorrectiveActionType =
  | 'REQUEST_BROKER_AMENDMENT'
  | 'ACCEPT_REVISED_CONFIRMATION'
  | 'UPDATE_INTERNAL_OMS_NOTE'
  | 'CORRECT_SSI_MAPPING'
  | 'DISCARD_DUPLICATE_DOC'
  | 'HOLD_SETTLEMENT';

export interface RecommendedAction {
  id: string;
  actionType: CorrectiveActionType;
  title: string;
  rationale: string;
  requiresSupervisorApproval: boolean;
  estimatedImpactSummary: string;
}

export interface AIInvestigation {
  id: string;
  exceptionCaseId: string;
  tradeId?: string;
  status: 'READY' | 'UNAVAILABLE_FALLBACK';
  exceptionSummary: string;
  possibleRootCauses: string[];
  detailedExplanation: string;
  citedEvidence: Array<{
    evidenceId: string;
    label: string;
    sourceText: string;
    locationReference: string;
  }>;
  similarHistoricalCaseIds: string[];
  recommendedActions: RecommendedAction[];
  limitationsNotice: string;
  brokerClarificationDraft: string;
  confidenceScore: number;
  generatedAt: string;
}

export interface CaseComment {
  id: string;
  authorUserId: string;
  authorName: string;
  authorRole: UserRole;
  message: string;
  createdAt: string;
}

export interface ExceptionCase {
  id: string;
  organizationId: string;
  tradeId?: string;
  documentId?: string;
  matchingResultId?: string;
  counterpartyId?: string;
  exceptionType: ExceptionType;
  status: ExceptionStatus;
  assignedToUserId?: string;
  slaDeadlineAt: string;
  caseAgeHours: number;
  riskAssessment: RiskAssessment;
  summary: string;
  comments: CaseComment[];
  latestInvestigationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalRequest {
  id: string;
  exceptionCaseId: string;
  tradeId?: string;
  actionType: CorrectiveActionType;
  requestedByUserId: string;
  requestedByName: string;
  financialImpact: MoneyAmount;
  justification: string;
  proposedPayloadSummary: string;
  supportingEvidenceSummary: string;
  priorityLevel: PriorityLevel;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CLARIFICATION_REQUESTED';
  reviewedByUserId?: string;
  reviewedByName?: string;
  decisionComment?: string;
  requestedAt: string;
  decidedAt?: string;
}

export interface NotificationItem {
  id: string;
  recipientUserId: string | 'ALL';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  targetRoute: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  organizationId: string;
  timestamp: string;
  actorUserId: string;
  actorDisplayName: string;
  actorRole: UserRole | 'SYSTEM';
  category:
    | 'DOCUMENT'
    | 'EXTRACTION'
    | 'MATCHING'
    | 'SETTLEMENT'
    | 'EXCEPTION'
    | 'AI'
    | 'APPROVAL'
    | 'ADMIN';
  action: string;
  targetEntityType: string;
  targetEntityId: string;
  previousValue?: string;
  updatedValue?: string;
  result: 'SUCCESS' | 'BLOCKED' | 'FLAGGED';
  summary: string;
  isImmutable: true;
}

export interface AppSettings {
  workspaceName: string;
  dateFormat: 'YYYY-MM-DD' | 'DD-MMM-YYYY';
  currencyDisplay: 'INR_SYMBOL' | 'INR_CODE';
  tableDensity: 'BALANCED' | 'COMPACT';
  matchingTolerances: {
    priceTolerancePaise: number;
    quantityToleranceShares: number;
    settlementDateToleranceDays: number;
    fuzzyCandidateThreshold: number;
  };
  riskWeights: {
    exposureWeightPct: number;
    deadlineWeightPct: number;
    counterpartyWeightPct: number;
    severityWeightPct: number;
  };
  aiConfig: {
    manualReviewConfidenceThreshold: number;
    requireEvidenceCitations: boolean;
    simulateServiceOutage: boolean;
  };
  notifications: {
    slaWarningHours: number;
    notifyOnAssignment: boolean;
    notifyOnApprovalDecision: boolean;
  };
}

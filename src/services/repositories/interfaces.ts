import type {
  AIInvestigation,
  AppSettings,
  ApprovalRequest,
  AuditEvent,
  ConfirmationVersion,
  Counterparty,
  DocumentFormat,
  DocumentRecord,
  ExceptionCase,
  ExceptionStatus,
  ExtractedTradeField,
  MatchingResult,
  MatchingRun,
  NotificationItem,
  Organization,
  SettlementInstruction,
  SettlementReadinessResult,
  Trade,
  TradeBatch,
  User,
} from '@/types/domain';

export interface UploadDocumentInput {
  fileName: string;
  format: DocumentFormat;
  fileSizeBytes: number;
  sourceChannel: DocumentRecord['sourceChannel'];
  counterpartyId?: string;
  linkedTradeId?: string;
  presetScenario?: 'RELIANCE_V2_FIXED' | 'LOW_CONFIDENCE_SCAN' | 'DUPLICATE_CONFIRMATION' | 'CLEAN_TCS_FIX' | 'CORRUPT_FAIL';
}

export interface VerifyFieldInput {
  fieldId: string;
  action: 'VERIFY' | 'CORRECT' | 'FLAG';
  correctedValue?: string;
  correctionReason?: string;
}

export interface SubmitApprovalInput {
  exceptionCaseId: string;
  actionType: ApprovalRequest['actionType'];
  justification: string;
  proposedPayloadSummary: string;
}

export interface DecideApprovalInput {
  approvalId: string;
  decision: 'APPROVED' | 'REJECTED' | 'CLARIFICATION_REQUESTED';
  comment: string;
}

export interface ITradeSureRepository {
  // Auth & Users
  getOrganization(): Promise<Organization>;
  listUsers(): Promise<User[]>;
  getCurrentUser(): Promise<User | null>;
  loginDemoUser(userId: string): Promise<User>;
  logout(): Promise<void>;
  createUser(input: Omit<User, 'id' | 'organizationId' | 'isSimulatedDemoUser' | 'lastLoginAt'>): Promise<User>;
  updateUser(userId: string, patch: Partial<Pick<User, 'fullName' | 'email' | 'role' | 'title' | 'desk' | 'status'>>): Promise<User>;

  // Trades & Batches
  listTradeBatches(): Promise<TradeBatch[]>;
  listTrades(): Promise<Trade[]>;
  getTradeById(tradeId: string): Promise<Trade | undefined>;

  // Documents & Extraction Review
  listDocuments(): Promise<DocumentRecord[]>;
  getDocumentById(docId: string): Promise<DocumentRecord | undefined>;
  getExtractedFields(docId: string): Promise<ExtractedTradeField[]>;
  uploadDocument(input: UploadDocumentInput): Promise<DocumentRecord>;
  retryDocumentProcessing(docId: string): Promise<DocumentRecord>;
  resolveDuplicateDocument(docId: string, action: 'LINK_AS_AMENDMENT' | 'DISCARD'): Promise<DocumentRecord>;
  verifyExtractedField(docId: string, input: VerifyFieldInput): Promise<ExtractedTradeField>;
  approveDocumentExtraction(docId: string): Promise<DocumentRecord>;

  // Confirmation Versions
  listConfirmationVersions(tradeId: string): Promise<ConfirmationVersion[]>;
  selectAuthoritativeVersion(tradeId: string, versionId: string, reason: string): Promise<ConfirmationVersion[]>;

  // Matching
  listMatchingRuns(): Promise<MatchingRun[]>;
  getMatchingResults(runId: string): Promise<MatchingResult[]>;
  getTradeComparison(tradeId: string): Promise<MatchingResult | undefined>;
  runDeterministicMatching(batchId: string, documentIds: string[]): Promise<MatchingRun>;
  selectAmbiguousCandidate(resultId: string, tradeId: string): Promise<MatchingResult>;

  // Settlement Readiness
  listSettlementReadiness(): Promise<SettlementReadinessResult[]>;
  validateTradeSettlement(tradeId: string): Promise<SettlementReadinessResult>;

  // Exceptions & Investigations
  listExceptions(): Promise<ExceptionCase[]>;
  getExceptionById(caseId: string): Promise<ExceptionCase | undefined>;
  createExceptionFromComparison(tradeId: string, summary?: string): Promise<ExceptionCase>;
  assignException(caseId: string, assigneeUserId: string): Promise<ExceptionCase>;
  updateExceptionStatus(caseId: string, status: ExceptionStatus, note?: string): Promise<ExceptionCase>;
  addCaseComment(caseId: string, message: string): Promise<ExceptionCase>;
  reverifyAndResolveException(caseId: string): Promise<ExceptionCase>;
  getOrRunAIInvestigation(caseId: string, forceRefresh?: boolean): Promise<AIInvestigation>;

  // Approvals (Maker-Checker)
  listApprovals(): Promise<ApprovalRequest[]>;
  submitApprovalRequest(input: SubmitApprovalInput): Promise<ApprovalRequest>;
  decideApprovalRequest(input: DecideApprovalInput): Promise<ApprovalRequest>;

  // Counterparties & SSI
  listCounterparties(): Promise<Counterparty[]>;
  createCounterparty(input: Omit<Counterparty, 'id' | 'organizationId'>): Promise<Counterparty>;
  updateCounterparty(id: string, patch: Partial<Counterparty>): Promise<Counterparty>;
  listSsis(): Promise<SettlementInstruction[]>;
  createSsi(input: Omit<SettlementInstruction, 'id' | 'version'>): Promise<SettlementInstruction>;
  updateSsi(id: string, patch: Partial<SettlementInstruction>): Promise<SettlementInstruction>;

  // Notifications, Audit, Settings
  listNotifications(userId?: string): Promise<NotificationItem[]>;
  markNotificationRead(notificationId: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
  listAuditEvents(): Promise<AuditEvent[]>;
  getSettings(): Promise<AppSettings>;
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>;
  resetDemoData(): Promise<void>;
}

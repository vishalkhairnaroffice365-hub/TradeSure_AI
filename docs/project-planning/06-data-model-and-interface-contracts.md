# 06 — Common Data Model, Interface Contracts & Mock Data Strategy

---

## 1. Financial Precision & Identifier Standards

- **Monetary Representation (Zero Float Drift):** Never use IEEE-754 floating-point numbers (`number` floats) for authoritative financial sums, differences, or tolerance checks. Represent monetary values using a canonical `MoneyAmount` contract storing **exact integer paise** (`amountPaise: number`, safe up to ~₹90 trillion in JS `Number.MAX_SAFE_INTEGER`) alongside a formatted decimal string (`decimal: string`, e.g., `"1505.00"`) and currency (`"INR"`).
- **Date & Time Formats:** Trade/settlement dates use ISO calendar strings (`"YYYY-MM-DD"`, e.g., `"2026-12-10"`). Timestamps use ISO-8601 (`"2026-12-10T14:30:00+05:30"`).
- **Deterministic Identifier Conventions:**
  - `ORG-001` (Organization)
  - `USR-001..005` (Users)
  - `TRD-2026-0101..` (Internal OMS Trades)
  - `BAT-20261210-A` (OMS Batches)
  - `DOC-2026-0101..` (Broker Documents)
  - `VER-2026-0101-V1` (Confirmation Versions)
  - `MTH-2026-0101` (Matching Results)
  - `CTP-001..` (Counterparties)
  - `SSI-001..` (Standing Settlement Instructions)
  - `EX-2026-001..` (Exception Cases)
  - `APP-2026-001..` (Approvals)
  - `AUD-2026-0001..` (Audit Events)

---

## 2. Conceptual Entity Relationship Diagram

```mermaid
erDiagram
    Organization ||--o{ User : "employs (simulated)"
    Organization ||--o{ Counterparty : "trades with"
    Counterparty ||--o{ SettlementInstruction : "has approved SSIs"
    TradeBatch ||--o{ Trade : "contains"
    Counterparty ||--o{ Trade : "executes"
    Trade ||--o{ ConfirmationVersion : "receives versions"
    Document ||--o{ ExtractedTradeField : "yields"
    ExtractedTradeField ||--|| TradeEvidence : "backed by passport"
    Document ||--o{ ConfirmationVersion : "backs"
    Trade ||--o{ MatchingResult : "evaluated in"
    MatchingResult ||--o{ FieldComparison : "contains deltas"
    Trade ||--o| SettlementReadinessResult : "validated via 3-way"
    Trade ||--o{ ExceptionCase : "triggers"
    ExceptionCase ||--|| RiskAssessment : "prioritized by"
    ExceptionCase ||--o{ AIInvestigation : "analyzed by"
    AIInvestigation ||--o{ RecommendedAction : "proposes"
    ExceptionCase ||--o{ Approval : "requires Maker-Checker"
    User ||--o{ ExceptionCase : "assigned to"
    User ||--o{ Approval : "submits / decides"
    User ||--o{ Notification : "receives"
    Organization ||--o{ AuditEvent : "records append-only"
```

---

## 3. Canonical Domain Interfaces (TypeScript Contracts)

```typescript
export type UserRole = 'ANALYST' | 'SUPERVISOR' | 'ADMIN' | 'AUDITOR';

export interface MoneyAmount {
  currency: 'INR';
  amountPaise: number; // Authoritative integer minor units (e.g., INR 1,505.00 = 150500)
  decimal: string;     // Exact decimal string (e.g., "1505.00")
}

export interface Organization {
  id: string;
  name: string;
  code: string;
  marketSegment: 'INDIAN_CASH_EQUITY';
  defaultSettlementCycle: 'T+1';
  cutoffTimeIst: string; // e.g., "16:30"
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

export interface Trade {
  id: string;
  organizationId: string;
  batchId: string;
  omsOrderRef: string;
  brokerRef?: string;
  tradeDate: string;       // YYYY-MM-DD
  settlementDate: string;  // YYYY-MM-DD (T+1 default)
  exchange: 'NSE' | 'BSE';
  symbol: string;          // e.g., "RELIANCE"
  instrumentName: string;  // e.g., "Reliance Industries Ltd."
  isin: string;            // e.g., "INE002A01018"
  side: 'BUY' | 'SELL';
  quantity: number;        // Positive integer shares
  price: MoneyAmount;
  grossValue: MoneyAmount;
  netValue: MoneyAmount;
  counterpartyId: string;
  internalSsiId: string;
  activeConfirmationVersionId?: string;
  matchStatus: 'PENDING' | 'MATCHED' | 'MISMATCHED' | 'AMBIGUOUS' | 'UNMATCHED_NO_DOC' | 'UNMATCHED_NO_OMS';
  settlementStatus: 'PENDING' | 'SETTLEMENT_READY' | 'SSI_MISMATCH' | 'BLOCKED_EXCEPTION' | 'HOLD';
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

export interface Document {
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
  overallConfidence: number; // 0..100
  errorMessage?: string;
  uploadedByUserId: string;
  uploadedAt: string;
}

export interface TradeEvidence {
  id: string;
  documentId: string;
  documentRef: string;        // e.g., "DOC-2026-0104 (v1)"
  locationReference: string;  // e.g., "Page 1, Line 14" or "Sheet1!E8" or "FIX Tag 44"
  originalExtractedText: string;
  confidenceScore: number;    // 0..100
  extractionVersion: string;  // e.g., "ext-v1.2"
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'CORRECTED_BY_HUMAN' | 'LOW_CONFIDENCE_FLAGGED';
  boundingBox?: { page: number; x: number; y: number; width: number; height: number };
}

export interface ExtractedTradeField {
  id: string;
  documentId: string;
  fieldKey: 'instrumentName' | 'isin' | 'side' | 'quantity' | 'price' | 'tradeDate' | 'settlementDate' | 'counterparty' | 'brokerRef' | 'dpId' | 'clientId';
  fieldLabel: string;
  extractedValue: string;
  normalizedValue: string;
  humanCorrectedValue?: string;
  correctionReason?: string;
  verifiedByUserId?: string;
  verifiedAt?: string;
  evidence: TradeEvidence;
}

export interface ConfirmationVersion {
  id: string;
  tradeId: string;
  documentId: string;
  versionNumber: number;
  receivedAt: string;
  amendmentReason?: string;
  changedFieldsFromPrevious: string[];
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
}

export interface MatchingResult {
  id: string;
  runId: string;
  tradeId?: string;
  documentId?: string;
  confirmationVersionId?: string;
  outcome: 'CLEAN_MATCH' | 'FIELD_MISMATCH' | 'AMBIGUOUS_CANDIDATES' | 'MISSING_CONFIRMATION' | 'MISSING_OMS_RECORD' | 'DUPLICATE_CONFIRMATION';
  candidateScore?: number; // 0..100 for deterministic candidate ranking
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
  sebiMemberRef: string; // Fictional demo identifier
  riskTier: 'LOW' | 'MEDIUM' | 'HIGH';
  opsContactEmail: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface SettlementInstruction {
  id: string;
  counterpartyId: string;
  marketSegment: 'NSE_EQUITY' | 'BSE_EQUITY';
  depository: 'NSDL' | 'CDSL';
  dpIdMasked: string;        // e.g., "IN30XXXX"
  clientIdMasked: string;    // e.g., "XXXX4821"
  custodianBic: string;
  clearingMemberId: string;
  settlementMode: 'DVP';
  effectiveFrom: string;
  approvalStatus: 'APPROVED' | 'DRAFT' | 'EXPIRED';
}

export interface SettlementReadinessResult {
  id: string;
  tradeId: string;
  approvedSsiId?: string;
  threeWayStatus: 'SETTLEMENT_READY' | 'SSI_MISMATCH' | 'BLOCKED_ECONOMIC_BREAK' | 'MISSING_APPROVED_SSI';
  brokerVsApprovedMatched: boolean;
  omsVsApprovedMatched: boolean;
  mismatchedAttributes: string[];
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

export interface RiskAssessment {
  priorityLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  priorityScore: number; // 0..100
  financialExposure: MoneyAmount;
  hoursToSettlementCutoff: number;
  isOverdue: boolean;
  counterpartyRiskWeight: number;
  scoringBreakdown: {
    exposurePoints: number;
    deadlinePoints: number;
    counterpartyPoints: number;
  };
}

export interface RecommendedAction {
  id: string;
  actionType:
    | 'REQUEST_BROKER_AMENDMENT'
    | 'ACCEPT_REVISED_CONFIRMATION'
    | 'UPDATE_INTERNAL_OMS_NOTE'
    | 'CORRECT_SSI_MAPPING'
    | 'DISCARD_DUPLICATE_DOC'
    | 'HOLD_SETTLEMENT';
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
  rootCauseSummary: string;
  detailedExplanation: string;
  citedEvidenceIds: string[];
  similarHistoricalCaseIds: string[];
  recommendedActions: RecommendedAction[];
  brokerClarificationDraft?: string;
  confidenceScore: number;
  generatedAt: string;
  modelDisclaimer: string;
}

export interface ExceptionCase {
  id: string;
  organizationId: string;
  tradeId?: string;
  documentId?: string;
  matchingResultId?: string;
  exceptionType: ExceptionType;
  status: ExceptionStatus;
  assignedToUserId?: string;
  slaDeadlineAt: string;
  riskAssessment: RiskAssessment;
  summary: string;
  latestInvestigationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Approval {
  id: string;
  exceptionCaseId: string;
  tradeId?: string;
  actionType: RecommendedAction['actionType'];
  requestedByUserId: string; // Maker
  justification: string;
  proposedPayloadSummary: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedByUserId?: string; // Checker (must !== requestedByUserId)
  decisionComment?: string;
  requestedAt: string;
  decidedAt?: string;
}

export interface Notification {
  id: string;
  recipientUserId: string;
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
  category: 'DOCUMENT' | 'EXTRACTION' | 'MATCHING' | 'SETTLEMENT' | 'EXCEPTION' | 'AI' | 'APPROVAL' | 'ADMIN';
  action: string;
  targetEntityType: string;
  targetEntityId: string;
  summary: string;
  beforeSnapshot?: Record<string, unknown>;
  afterSnapshot?: Record<string, unknown>;
  isImmutable: true;
}
```

---

## 4. Core State Transitions

```mermaid
stateDiagram-v2
    [*] --> OPEN : Exception Detected
    OPEN --> IN_INVESTIGATION : Analyst Assigned / Opened
    IN_INVESTIGATION --> PENDING_BROKER_REPLY : Clarification Sent (Drafted/Manual)
    IN_INVESTIGATION --> PENDING_APPROVAL : Maker Submits Action
    PENDING_BROKER_REPLY --> IN_INVESTIGATION : Revised Confirmation v2 Uploaded
    PENDING_APPROVAL --> CHANGES_REQUESTED : Supervisor Rejects (Reason Required)
    CHANGES_REQUESTED --> IN_INVESTIGATION : Analyst Revises
    PENDING_APPROVAL --> RESOLVED : Supervisor Approves & Trade Reverified
    OPEN --> ESCALATED_OVERDUE : T+1 Cutoff Breached
    IN_INVESTIGATION --> ESCALATED_OVERDUE : T+1 Cutoff Breached
    ESCALATED_OVERDUE --> PENDING_APPROVAL : Urgent Action Submitted
    RESOLVED --> [*]
```

---

## 5. Reference Discrepancy Scenario & Example JSON

**Scenario (`EX-2026-001`):** Reliance Industries Price Mismatch
- **Internal OMS (`TRD-2026-0104`):** `RELIANCE` (`INE002A01018`), `BUY`, `1,000` shares @ `INR 1,500.00` (`150000` paise) → Gross `INR 15,00,000.00` (`150000000` paise).
- **Broker Confirmation (`DOC-2026-0104`, v1):** `RELIANCE`, `BUY`, `1,000` shares @ `INR 1,505.00` (`150500` paise) → Gross `INR 15,05,000.00` (`150500000` paise).
- **Expected Discrepancy:** Price diff = `+INR 5.00/share` (`+500` paise); Gross trade value diff = `INR 5,000.00` (`500000` paise); Type = `PRICE_MISMATCH`.

```json
{
  "exceptionId": "EX-2026-001",
  "tradeId": "TRD-2026-0104",
  "exceptionType": "PRICE_MISMATCH",
  "status": "IN_INVESTIGATION",
  "assignedTo": { "id": "USR-002", "fullName": "Yuvraj Vikhe", "role": "ANALYST" },
  "comparison": {
    "fieldKey": "price",
    "internalOmsValue": "INR 1,500.00",
    "brokerConfirmationValue": "INR 1,505.00",
    "varianceDisplay": "+INR 5.00 / share (Gross: +INR 5,000.00)",
    "variancePaise": 500000,
    "status": "MISMATCH"
  },
  "evidencePassport": {
    "documentRef": "DOC-2026-0104 (Kotak_Reliance_v1.pdf)",
    "locationReference": "Page 1, Line 14",
    "originalExtractedText": "RATE/SH: INR 1,505.00",
    "confidenceScore": 96,
    "extractionVersion": "ext-v1.2",
    "verificationStatus": "VERIFIED"
  }
}
```

---

## 6. Future FastAPI REST API Contract Map (Phase 8–13)

| Domain | Future REST Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/v1/auth/login`, `GET /api/v1/auth/me` |
| **Trades** | `GET /api/v1/trades`, `GET /api/v1/trades/{id}`, `GET /api/v1/trades/{id}/versions` |
| **Documents & Extraction** | `GET /api/v1/documents`, `POST /api/v1/documents/upload`, `GET /api/v1/documents/{id}/fields`, `PATCH /api/v1/documents/{id}/fields/{fieldId}` |
| **Matching & Settlement** | `POST /api/v1/matching/runs`, `GET /api/v1/matching/runs/{runId}`, `POST /api/v1/settlement/validate/{tradeId}` |
| **Exceptions & Approvals** | `GET /api/v1/exceptions`, `GET /api/v1/exceptions/{id}`, `POST /api/v1/exceptions/{id}/assign`, `POST /api/v1/approvals`, `POST /api/v1/approvals/{id}/decision` |
| **AI Investigation** | `POST /api/v1/investigations/run`, `GET /api/v1/investigations/{exceptionId}` |
| **Admin & Audit** | `GET/POST/PATCH /api/v1/counterparties`, `GET/POST/PATCH /api/v1/ssi`, `GET/POST/PATCH /api/v1/users`, `GET/PUT /api/v1/settings`, `GET /api/v1/audit-events` |

---

## 7. Comprehensive Mock Data Strategy (15 Mandatory Scenarios)

A single cohesive relational mock dataset (`src/services/mock/seedData.ts`) will link consistent `Trade`, `Document`, `ExtractedTradeField`, `ConfirmationVersion`, `MatchingResult`, `SettlementInstruction`, `ExceptionCase`, `Approval`, `Notification`, and `AuditEvent` records across all 25 screens:

| # | Scenario | Seeded Mock Record Representation |
| :--- | :--- | :--- |
| **1** | **Correctly Matched Trades (STP)** | 8+ clean Indian equities (`TCS`, `INFY`, `HDFCBANK`, `ITC`, etc.) matching OMS + Approved SSI → `SETTLEMENT_READY` |
| **2** | **Price Mismatch** | `TRD-2026-0104` / `EX-2026-001` — Reliance Industries `1,000` sh @ OMS `INR 1,500.00` vs Broker `INR 1,505.00` (`INR 5,000` exposure) |
| **3** | **Quantity Mismatch** | `TRD-2026-0105` / `EX-2026-002` — Infosys OMS `2,500` sh vs Broker `2,400` sh (`100` sh short) |
| **4** | **Settlement Date Mismatch** | `TRD-2026-0106` / `EX-2026-003` — TCS OMS `T+1` vs Broker confirmation showing `T+2` |
| **5** | **Counterparty Mismatch** | `TRD-2026-0107` / `EX-2026-004` — ICICI Bank booked under `MOTILAL-EQ` vs confirmation from `KOTAK-INST` |
| **6** | **Incorrect SSI Reference** | `TRD-2026-0108` / `EX-2026-005` — HDFC Bank economic fields match, but Broker PDF cites expired DP ID `IN300183` vs Approved `IN301549` |
| **7** | **Duplicate Confirmation** | `DOC-2026-0110` — Duplicate SHA-256 / broker ref flagged `DUPLICATE_SUSPECTED` |
| **8** | **Updated / Revised Confirmation** | `TRD-2026-0109` — `v1` had fee break, `v2` PDF uploaded with amendment reason; awaits analyst & supervisor verification |
| **9** | **Missing Document** | `TRD-2026-0111` / `EX-2026-007` — Internal OMS trade exists with no broker confirmation before T+1 cutoff |
| **10** | **Low-Confidence Extraction** | `DOC-2026-0112` — Scanned broker note with OCR confidence `62%` on execution price (`NEEDS_MANUAL_REVIEW`) |
| **11** | **Ambiguous Matching Candidates** | `DOC-2026-0113` — Split lot matches two candidate OMS blocks (`TRD-2026-0112`, `TRD-2026-0113`) requiring human selection |
| **12** | **Pending Approvals** | `APP-2026-001`, `APP-2026-002` — Submitted by Yuvraj Vikhe / Akanksha Naik awaiting Vishal Khairnar decision |
| **13** | **Rejected Approval** | `APP-2026-003` — Rejected by Vishal Khairnar with comment requesting original counterparty email evidence (`CHANGES_REQUESTED`) |
| **14** | **Resolved Exceptions** | `EX-2026-008`, `EX-2026-009` — Historical closed cases serving both Reports and Controlled Learning precedent lookup |
| **15** | **Overdue Settlement Case** | `EX-2026-010` — Past T+1 cutoff (`ESCALATED_OVERDUE`, Priority `CRITICAL • 98`) |

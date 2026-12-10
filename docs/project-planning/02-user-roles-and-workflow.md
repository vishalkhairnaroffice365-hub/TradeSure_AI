# 02 — User Roles, Team Directory & Application Workflows

---

## 1. Official Five-Member Project Team & Simulated Demo Directory

Per project governance, the following five official team member names are used across simulated demo accounts, operational queues, notifications, and audit logs.

> **Disclaimer:** Only Vishal Khairnar's role as **Technical Lead** reflects actual project designation. All application roles, trade assignments, approvals, and activities below represent **simulated demonstration data** for fictional Indian cash-equity operations—never real financial transactions.

| Member Name | Actual Project Designation | Simulated In-App Demo Persona | Simulated Display Title | Primary Demo Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Vishal Khairnar** | Technical Lead | **Operations Supervisor** (`SUP-01`) | Demo Operations Supervisor | Reviews critical breaks, assigns cases, approves/rejects corrective actions |
| **Yuvraj Vikhe** | Team Member | **Operations Analyst** (`ANA-01`) | Demo Senior Ops Analyst | Uploads confirmations, verifies Trade Evidence Passport, investigates exceptions |
| **Akanksha Naik** | Team Member | **Operations Analyst** (`ANA-02`) | Demo Settlement Analyst | Validates Three-Way SSI Readiness, handles revised confirmations & mismatches |
| **Sameer Jadhav** | Team Member | **System Administrator** (`ADM-01`) | Demo Platform Admin | Manages counterparties, approved SSIs, matching tolerances, risk rules, users |
| **Athrv Chavan** | Team Member | **Auditor / Read-Only** (`AUD-01`) | Demo Compliance Auditor | Inspects Trade Evidence Passports, approval chains, reports, and audit logs |

---

## 2. Application User Roles & Permission Matrix

### Role Definitions
1. **Operations Analyst (`ANALYST`):** Front-line post-trade operator executing document upload, extraction verification, trade matching, SSI checks, exception investigation, broker clarification drafting, and submitting corrective actions for approval.
2. **Operations Supervisor (`SUPERVISOR`):** Team lead monitoring SLA/T+1 deadlines, workload distribution, reassigning cases, approving/rejecting Maker-Checker corrective actions, and reviewing team KPIs.
3. **System Administrator (`ADMIN`):** Platform custodian managing user accounts, role assignments, counterparty master data, approved SSI records, matching tolerance rules, and risk-priority weights.
4. **Auditor / Read-Only User (`AUDITOR`):** Independent compliance/audit reviewer with full read access to trades, evidence passports, AI explanations, approvals, reports, and audit trails, with zero mutation privileges.

### Role-Permission Matrix

| Capability / Module | Operations Analyst | Operations Supervisor | System Admin | Auditor (Read-Only) |
| :--- | :---: | :---: | :---: | :---: |
| **View Role Dashboard** | Own + Team Summary | Full Team + SLA View | System Health + Config View | Compliance + Audit Summary |
| **Trade Book & Trade Details** | Read | Read | Read | Read |
| **Upload Broker Documents** | Create / Re-upload | Create / Re-upload | Read Only | Read Only |
| **Verify / Correct Extracted Fields** | Update (with Evidence) | Update / Override | Read Only | Read Only |
| **Select OMS Batch & Run Matching** | Execute | Execute | Read Only | Read Only |
| **Trigger Settlement Readiness Check** | Execute | Execute | Read Only | Read Only |
| **View Exception Queue** | Read All / Filter | Read All / Filter | Read Summary | Read All |
| **Investigate & Update Assigned Cases** | Update (Assigned) | Update (Any Case) | None | Read Only |
| **Assign / Reassign Exception Cases** | Self-Assign (Unassigned) | Assign / Reassign Any | None | None |
| **Run / View AI Investigation** | Execute & Read | Execute & Read | Read Only | Read Only |
| **Draft Broker Clarification Notice** | Create Draft | Create / Review Draft | None | Read Only |
| **Submit Corrective Action for Approval** | Submit (Maker) | Submit (Maker) | None | None |
| **Approve / Reject Corrective Action** | **Denied** | **Approve / Reject (Checker)** | **Denied** | **Denied** |
| **Resolve / Close Exception Case** | Close after Approval / Clean Re-match | Force Close (Audited) / Post-Approval | None | None |
| **Manage Counterparties & Approved SSIs** | Read Only | Read Only | **Create / Update / Deactivate** | Read Only |
| **Manage Users & Role Assignments** | None | Read Team Roster | **Create / Update / Disable** | Read Only |
| **Configure Matching & Risk Rules** | Read Only | Read Only | **Update** | Read Only |
| **View & Export Reports** | Operational Reports | Full Reports + Export | Config / System Reports | Full Compliance Reports + Export |
| **View Audit Log** | Case-Scoped History | Full Operational Audit | Full System Audit | Full Immutable Audit + Export |
| **Personal User Profile & Preferences** | Read / Update Own | Read / Update Own | Read / Update Own | Read / Update Own |

> **Security Boundary Note:** In Phases 1–7, role switching and permission checks are **simulated in the frontend** via the Auth Context and Route/Action Guards to validate UX. Real cryptographic authentication (JWT/sessions) and server-side RBAC enforcement will be implemented in **Phase 8 (FastAPI)**.

---

## 3. Primary End-to-End Workflow (25-Step Lifecycle)

```mermaid
flowchart TD
    A[1. Login Demo Role] --> B[2. Role-Based Dashboard]
    B --> C[3. Document Center]
    C --> D[4. Upload Broker Confirmation]
    D --> E[5. Document Processing / Parsing]
    E --> F[6. Extraction Review]
    F --> G[7. Verify Extracted Fields]
    G --> H[8. Inspect Trade Evidence Passport]
    H --> I[9. Select Internal OMS Batch]
    I --> J[10. Run Deterministic Trade Matching]
    J --> K[11. Matching Results]
    K --> L[12. Trade Comparison View]
    L --> M[13. 3-Way Settlement Readiness Check]
    M --> N{Discrepancy or SSI Break?}
    N -- No --> CLEAN[Clean Match -> Settlement Ready -> Audit & Dashboard]
    N -- Yes --> O[14. Detect Exception Case]
    O --> P[15. Calculate Deadline-Aware Priority]
    P --> Q[16. Assign Operations Analyst]
    Q --> R[17. AI Investigation]
    R --> S[18. Review Supporting Evidence]
    S --> T[19. Review Recommended Corrective Action]
    T --> U[20. Prepare Broker Clarification / Action Draft]
    U --> V[21. Supervisor Approval Queue]
    V --> W{Approved?}
    W -- Rejected --> T
    W -- Approved --> X[22. Receive Updated Confirmation v2+]
    X --> Y[23. Reverify Trade & Version Diff]
    Y --> Z[24. Resolve Exception & Save Append-Only Audit]
    Z --> AA[25. Update Dashboard & Operational Reports]
```

---

## 4. Alternative & Edge-Case Workflows

### A. Clean STP Path (Successfully Matched Trades)
- Trades whose economic fields match within configured tolerances AND pass Three-Way SSI Validation transition directly to `MATCHED` → `SETTLEMENT_READY`.
- **Rule:** Successfully matched trades **never** enter the Exception Queue; they log an automated `MATCH_PASSED` audit event and increment straight-through processing (STP) metrics.

### B. Missing Broker Confirmation / Missing Internal OMS Record
```mermaid
flowchart LR
    M1[Run Batch Matching] --> M2{Missing Side?}
    M2 -- OMS Trade Present, No Broker Doc --> M3[Status: UNMATCHED_NO_CONFIRMATION]
    M2 -- Broker Doc Present, No OMS Trade --> M4[Status: UNMATCHED_NO_OMS_RECORD]
    M3 --> M5[Create Exception: MISSING_CONFIRMATION]
    M4 --> M6[Create Exception: UNBOOKED_INTERNAL_TRADE]
    M5 --> M7[Draft Broker Chaser / Escalate Before T+1 Cutoff]
    M6 --> M8[Verify with Trading Desk / OMS Ingestion]
```

### C. Duplicate Documents & Low-Confidence Extraction
```mermaid
flowchart TD
    D1[Upload Document] --> D2{Hash / Ref Check}
    D2 -- Duplicate File or Trade+Version --> D3[Flag DUPLICATE_SUSPECTED -> Block Auto-Match -> Prompt Analyst: Link as Amendment or Discard]
    D2 -- Unique --> D4[Extract Fields]
    D4 --> D5{Field Confidence < Threshold?}
    D5 -- Yes --> D6[Status: NEEDS_MANUAL_REVIEW -> Highlight Low-Confidence Cells in Extraction Review]
    D5 -- No --> D7[Status: EXTRACTED_READY -> Proceed to Matching]
```

### D. Multiple Matching Candidates & Revised Broker Confirmations
- **Multiple Candidates:** Deterministic scorer ranks possible OMS records (`candidateScore`, exact mismatches highlighted). Analyst enters **Trade Comparison** to inspect side-by-side diffs and manually bind or split allocation rather than letting fuzzy matching auto-confirm.
- **Revised Confirmations (Version Intelligence):** When `v2` arrives for an existing trade, system keeps `v1` immutable, computes a field-by-field diff (`v1 → v2`), flags whether the delta resolves or introduces a break, and requires analyst + supervisor verification before marking `v2` as the active confirmed version.

### E. Incorrect SSI, Rejected Approvals, Unresolved & Overdue Cases
```mermaid
flowchart TD
    E1[Exception Detected] --> E2{Failure Mode}
    E2 -- Wrong Custodian / DP / Account --> E3[SSI_MISMATCH Exception -> Compare Doc vs OMS vs Approved SSI Master]
    E2 -- Supervisor Rejects Action --> E4[Return Case to Analyst with Rejection Reason -> Status: CHANGES_REQUESTED]
    E2 -- Broker Unresponsive / Open > SLA --> E5[Escalation Flag: OVERDUE_AT_RISK -> Priority Auto-Elevated to CRITICAL]
    E2 -- Unresolvable Before Cutoff --> E6[Mark SETTLEMENT_AT_RISK / HOLD -> Escalate to Desk & Supervisor]
```

### F. Document Processing Failure & AI Service Failure (Resilience Paths)
- **Document Processing Failure:** Corrupt PDF, unsupported encoding, or OCR timeout transitions document to `PROCESSING_FAILED` with specific diagnostic error, offering **Retry Processing** or **Manual Structured Entry Fallback** (with mandatory Evidence attachment).
- **AI Service Failure:** If LLM/RAG times out, exceeds quota, or fails schema validation, the UI displays a calm `AI_UNAVAILABLE` banner inside the AI Investigation panel and immediately activates the **Manual Root-Cause & Action Worksheet**, preserving full access to Evidence Passport and side-by-side field comparison.

---

## 5. Inter-Module Data Flow

```mermaid
flowchart LR
    DOC[Document Center] -->|Raw File + Metadata| EXT[Extraction Review]
    EXT -->|Verified Fields + Evidence Passport| MATCH[Trade Matching]
    OMS[Trade Book / OMS Batches] -->|Canonical Internal Trades| MATCH
    MATCH -->|MatchResult + FieldComparisons| SET[Settlement Readiness]
    SSI[Counterparties & Approved SSI] -->|Approved Routing Rules| SET
    MATCH -->|Breaks / Unmatched / Duplicates| EXC[Exception Queue]
    SET -->|SSI Mismatches| EXC
    EXC -->|Case Context + Evidence| AI[AI Investigation]
    AI -->|Structured Recommendation| APP[Approval Queue]
    APP -->|Approved Action| EXC
    DOC & EXT & MATCH & SET & EXC & APP -->|Immutable Events| AUD[Audit Log]
    EXC & MATCH & SET -->|Aggregated Metrics| REP[Dashboard & Reports]
```

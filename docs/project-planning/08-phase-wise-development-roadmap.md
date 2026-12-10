# 08 — Phase-Wise Development Roadmap (Phases 0–13)

---

## 1. Phase Gate Governance

- **One Phase at a Time:** Never start the next phase until the current phase's mandatory completion report is verified and explicitly approved by the project owner.
- **Frontend-First Strategy:** Complete Phases 1–7 entirely with realistic mock data and repository interfaces before starting backend Phase 8.
- **Student Laptop Friendly:** Phases 1–7 require only Node.js + `npm` + Vite (~300 MB RAM). Backend services (Phases 8–13) run locally via Python `3.13` + PostgreSQL / lightweight containers without multi-service bloat.

```mermaid
flowchart LR
    P0[Phase 0: Discovery & Arch] --> P1[Phase 1: Design System]
    P1 --> P2[Phase 2: Auth & Dashboard]
    P2 --> P3[Phase 3: Docs & Extraction]
    P3 --> P4[Phase 4: Trade Book & Match]
    P4 --> P5[Phase 5: SSI & Exceptions]
    P5 --> P6[Phase 6: AI, Reports & Admin]
    P6 --> P7[Phase 7: Frontend QA & Signoff]
    P7 --> P8[Phase 8: FastAPI & Postgres]
    P8 --> P9[Phase 9: Doc Intelligence]
    P9 --> P10[Phase 10: Match & Risk Engine]
    P10 --> P11[Phase 11: Exception & Audit API]
    P11 --> P12[Phase 12: GenAI & RAG]
    P12 --> P13[Phase 13: Full Integration & E2E]
```

---

## 2. Frontend Phases (Phases 0–7)

### Phase 0 – Project Discovery and Architecture
- **Objective:** Audit workspace, finalize requirements, UX/UI specs, technical architecture, data contracts, security baseline, and persistent AI instructions.
- **Scope:** Zero source code, zero package installs, planning documents + `AGENTS.md` + Phase 0 completion report only.
- **Dependencies:** None.
- **Implementation Tasks:** Workspace inspection, public reference research, authoring `00`–`10` planning docs, `AGENTS.md`, and `phase-00-completion-report.md`.
- **Deliverables:** `docs/project-planning/00..10.md`, `AGENTS.md`, `docs/phase-reports/phase-00-completion-report.md`.
- **Acceptance Criteria:** All 11 planning docs, `AGENTS.md` (<24 KB), and completion report exist and cover all 25 screens, 21 entities, and 15 mock scenarios with zero boundary violations.
- **Testing Requirements:** File verification, contrast ratio calculation, `AGENTS.md` byte-size check, boundary verification.
- **Approval Requirements:** Project owner approval before Phase 1 initialization.

### Phase 1 – Design System and UI Foundation
- **Objective:** Initialize React + TypeScript + Vite project, design tokens, reusable UI/table components, layout foundation, and repository mock core.
- **Scope:** Tooling (`npm`, ESLint, Prettier, Vitest, Tailwind CSS, shadcn/ui, Radix UI, Lucide), `src/styles/` tokens, core `src/components/`, `src/types/`, `src/lib/` (paise math, `en-IN` formatters), `src/services/mock/` seed skeleton.
- **Dependencies:** Phase 0 approved.
- **Implementation Tasks:** Initialize Vite React-TS app, configure strict TypeScript + Tailwind tokens, build `StatusBadge`, `FinancialDataTable`, `CurrencyCell`, `SplitPane`, `EmptyState`, `ErrorBanner`, `MoneyAmount` precision helpers.
- **Deliverables:** Working Vite build, reusable design system showcase/smoke route, unit-tested financial formatters & paise math.
- **Acceptance Criteria:** `npm run build`, `npm run lint`, and `npm test` pass with zero TypeScript errors; contrast and `tabular-nums` verified.
- **Testing Requirements:** Vitest unit tests for paise arithmetic, `en-IN` formatting, and core UI component rendering.
- **Approval Requirements:** Phase 1 completion report + owner approval.

### Phase 2 – Login, Navigation and Dashboard
- **Objective:** Implement simulated authentication, 4-role RBAC navigation shell, header global search/notifications, User Profile, and Role-Based Dashboard.
- **Scope:** Screens 1 (Login), 2 (Dashboard), 25 (User Profile), Application Shell, Header Breadcrumbs, Notification Popover, Global Search (`Ctrl+K`).
- **Dependencies:** Phase 1 approved.
- **Implementation Tasks:** `AuthProvider` with 5 official simulated team personas, `RoleGuard`, responsive sidebar/header shell, Dashboard KPIs, T+1 countdown bar, Recharts trend chart, urgent exceptions table.
- **Deliverables:** Interactive login/role switcher, complete AppShell, Dashboard, and Profile views.
- **Acceptance Criteria:** All 4 roles see correct navigation items; Auditor cannot see mutation actions; simulated session survives refresh.
- **Testing Requirements:** RTL tests for Login validation, `RoleGuard` route restrictions, and Dashboard role adaptation.
- **Approval Requirements:** Phase 2 completion report + owner approval.

### Phase 3 – Document Center and Extraction Review
- **Objective:** Build multi-format Document Center, Upload modal, contextual Document Preview drawer, and Evidence Passport split-screen Extraction Review.
- **Scope:** Screens 5 (Document Center), 6 (Document Upload), 7 (Document Preview), 8 (Extraction Review).
- **Dependencies:** Phase 2 approved.
- **Implementation Tasks:** Document repository mock adapter, Zod upload validation + duplicate hash pre-check, format-aware previewer (PDF mockup, tabular Excel/CSV grid, FIX/SWIFT/XML view), field-level verification & edit-with-reason workflow.
- **Deliverables:** Complete document ingestion & Evidence Passport verification UX.
- **Acceptance Criteria:** Clicking field evidence highlights exact source reference in preview; low-confidence fields (<85%) require review; processing failure + retry flows work.
- **Testing Requirements:** Unit + component tests for upload validation, duplicate detection, and field verification audit logging.
- **Approval Requirements:** Phase 3 completion report + owner approval.

### Phase 4 – Trade Book and Trade Matching
- **Objective:** Implement Internal OMS Trade Book, Trade Details, Deterministic Batch Matching, Matching Results, Trade Comparison, and Confirmation Version History.
- **Scope:** Screens 3, 4, 9, 10, 11, 17.
- **Dependencies:** Phase 3 approved.
- **Implementation Tasks:** OMS batch repository, deterministic field-diff engine (paise-safe), ambiguous candidate comparison UI, Reliance `INR 1,500 vs 1,505` break view, `v1 → v2` Confirmation Version Intelligence timeline.
- **Deliverables:** End-to-end Trade Book → Matching → Comparison → Version History workflow.
- **Acceptance Criteria:** Clean matched trades do NOT create exceptions; revised `v2` confirmations never auto-overwrite `v1` without verification.
- **Testing Requirements:** Deterministic matching engine tests (price, qty, date, clean STP, ambiguous, missing doc/OMS).
- **Approval Requirements:** Phase 4 completion report + owner approval.

### Phase 5 – Settlement Readiness and Exception Management
- **Objective:** Build Three-Way Settlement Readiness (Broker ↔ OMS ↔ Approved SSI), Exception Queue, My Assigned Cases, Case Details, Risk Prioritization, and Supervisor Approval Queue.
- **Scope:** Screens 12, 13, 14, 15, 18.
- **Dependencies:** Phase 4 approved.
- **Implementation Tasks:** 3-way SSI matrix checker, deadline-aware priority scorer, case assignment & escalation flow, broker communication draft modal, Maker-Checker submission & Supervisor Approve/Reject drawer.
- **Deliverables:** Complete operational exception & Maker-Checker approval lifecycle.
- **Acceptance Criteria:** Analyst cannot approve own submission; Supervisor rejection requires comment and returns case to `CHANGES_REQUESTED`; overdue T+1 cases elevate to `CRITICAL`.
- **Testing Requirements:** Risk scoring unit tests, Maker-Checker RBAC tests, workflow state-transition tests.
- **Approval Requirements:** Phase 5 completion report + owner approval.

### Phase 6 – AI Investigation, Reports and Administration
- **Objective:** Implement connected AI Investigation panel (with manual fallback), Reports analytics, Immutable Audit Log, Counterparties & SSI Management, User Management, and Settings.
- **Scope:** Screens 16, 19, 20, 21, 22, 23, 24.
- **Dependencies:** Phase 5 approved.
- **Implementation Tasks:** Case-anchored AI Investigation + historical precedent cards + simulated outage fallback, Recharts operational reports + CSV/JSON export, live Audit Log ledger with JSON diff drawer, Admin CRUD for Counterparties/SSI/Users/Settings.
- **Deliverables:** All 25 screens complete and interconnected across all 15 mock scenarios.
- **Acceptance Criteria:** Every workflow action appends an immutable `AuditEvent`; Admin role enforcement blocks non-admins from mutating master data/settings; AI failure gracefully triggers Manual Worksheet.
- **Testing Requirements:** Settings weight-sum validation tests, audit-append tests, report CSV export tests, Admin RBAC tests.
- **Approval Requirements:** Phase 6 completion report + owner approval.

### Phase 7 – Frontend Testing and Final Approval
- **Objective:** Execute comprehensive end-to-end mock workflow validation, WCAG accessibility audit, responsive layout QA, and visual polish before freezing frontend v1.
- **Scope:** Entire React application (`tests/e2e/` with Playwright + Vitest suite).
- **Dependencies:** Phase 6 approved.
- **Implementation Tasks:** E2E Playwright specs covering Login → Upload → Verify → Match → SSI Check → Exception → AI Investigation → Approval → Reverify → Resolve → Audit; mobile/tablet viewport tests; keyboard-only navigation pass.
- **Deliverables:** Passing test reports, responsive screenshots, bug fixes, Phase 7 frontend sign-off report.
- **Acceptance Criteria:** All Vitest + Playwright tests pass after final edit; zero console errors; zero WCAG contrast/keyboard blockers.
- **Testing Requirements:** Full Vitest + RTL + Playwright E2E suite execution.
- **Approval Requirements:** Formal **Frontend Sign-Off** by project owner before Phase 8 begins.

---

## 3. Backend & Full Integration Phases (Phases 8–13)

### Phase 8 – Backend Foundation
- **Objective:** Stand up FastAPI modular monolith, PostgreSQL database, Alembic migrations, real JWT authentication, password hashing, and server-side RBAC.
- **Scope:** `backend/` project structure, SQLAlchemy 2.0 async models, Alembic initial schema, `/api/v1/auth`, `/api/v1/users`, `/api/v1/counterparties`, `/api/v1/ssi`, `/api/v1/settings`.
- **Dependencies:** Phase 7 approved.
- **Implementation Tasks:** Define normalized PostgreSQL tables matching `06-data-model`, configure Alembic, implement JWT + Argon2 auth, server-side RBAC dependency guards, seed script for demo organization + 5 demo profiles.
- **Deliverables:** Running FastAPI app with OpenAPI docs, Alembic migrations, seeded PostgreSQL DB.
- **Acceptance Criteria:** Unauthorized roles receive HTTP `403`; numeric money columns use `NUMERIC(18,2)` / integer paise `BIGINT`.
- **Testing Requirements:** Pytest API + RBAC + DB migration tests.
- **Approval Requirements:** Phase 8 completion report + owner approval.

### Phase 9 – Document Intelligence
- **Objective:** Implement local object storage (MinIO/filesystem), multi-format parsers, OCR fallback, Evidence Passport extraction, and ingestion APIs.
- **Scope:** PyMuPDF, pdfplumber, Tesseract OCR, pandas, openpyxl, Python email parser, lxml, FIX/SWIFT sample parsers, `/api/v1/documents/*`.
- **Dependencies:** Phase 8 approved.
- **Implementation Tasks:** SHA-256 duplicate detection, bounding-box/page/cell provenance extractor, confidence scoring, async task pipeline (FastAPI BackgroundTasks / Celery+Redis), field correction APIs.
- **Deliverables:** Working multi-format document extraction pipeline persisting `Document`, `ExtractedTradeField`, and `TradeEvidence`.
- **Acceptance Criteria:** Uploaded PDF/CSV/XLSX/FIX/XML samples extract normalized fields with accurate page/cell citations and confidence scores.
- **Testing Requirements:** Pytest parser suite across all supported sample formats + corrupt-file failure handling tests.
- **Approval Requirements:** Phase 9 completion report + owner approval.

### Phase 10 – Trade Matching and Risk Engine
- **Objective:** Implement deterministic matching engine, three-way SSI validator, Confirmation Version Intelligence, ML candidate ranker (scikit-learn/RapidFuzz), and deadline-aware risk engine.
- **Scope:** `/api/v1/trades/*`, `/api/v1/matching/*`, `/api/v1/settlement/*`.
- **Dependencies:** Phase 9 approved.
- **Implementation Tasks:** Exact + tolerance matching using `Decimal` arithmetic, RapidFuzz/scikit-learn candidate scoring (never auto-confirming breaks), 3-way SSI comparison, `v1 → v2` diff tracker, priority scoring service.
- **Deliverables:** Deterministic matching + risk prioritization backend APIs.
- **Acceptance Criteria:** `Decimal` match checks show zero rounding drift; clean trades stay out of exception queue; fuzzy candidates rank accurately without silent overrides.
- **Testing Requirements:** Pytest financial matching accuracy suite + edge-case matrix tests.
- **Approval Requirements:** Phase 10 completion report + owner approval.

### Phase 11 – Exception Management Backend
- **Objective:** Build persistent exception workflow engine, case assignment, Maker-Checker approval enforcement, notifications, and append-only audit log APIs.
- **Scope:** `/api/v1/exceptions/*`, `/api/v1/approvals/*`, `/api/v1/notifications/*`, `/api/v1/audit-events/*`, `/api/v1/reports/*`.
- **Dependencies:** Phase 10 approved.
- **Implementation Tasks:** Enforce Maker `!==` Checker constraint at DB/service layer, PostgreSQL append-only audit trigger/guard, notification dispatch, operational aggregation queries.
- **Deliverables:** Full exception lifecycle & compliance audit APIs.
- **Acceptance Criteria:** Self-approval returns HTTP `403/409`; audit table rejects `UPDATE`/`DELETE` operations.
- **Testing Requirements:** Pytest workflow state machine, Maker-Checker enforcement, and audit immutability tests.
- **Approval Requirements:** Phase 11 completion report + owner approval.

### Phase 12 – GenAI and RAG
- **Objective:** Implement provider-independent LLM investigation service, pgvector RAG over approved historical resolutions, structured JSON outputs, and AI safety/prompt-injection guards.
- **Scope:** `/api/v1/investigations/*`, pgvector embeddings, free-tier LLM provider adapter, strict Pydantic output schema, manual fallback behavior.
- **Dependencies:** Phase 11 approved.
- **Implementation Tasks:** Embed only supervisor-approved historical cases, retrieve top-k precedents, build evidence-grounded prompt with untrusted-document delimiters, validate cited IDs against DB before returning response, fallback on provider timeout.
- **Deliverables:** Evidence-grounded AI Investigation API + safety verification suite.
- **Acceptance Criteria:** AI never invents unverified trade values; prompt-injection test payloads inside uploaded PDFs cannot alter system actions or trigger approvals.
- **Testing Requirements:** Pytest AI schema validation, citation verification, prompt-injection resistance, and outage-fallback tests.
- **Approval Requirements:** Phase 12 completion report + owner approval.

### Phase 13 – Complete Integration and Final Testing
- **Objective:** Replace frontend mock adapters with live FastAPI REST adapters, execute full-stack security, performance, and synthetic dataset validation, and prepare deployment documentation.
- **Scope:** `src/services/adapters/` activation, Docker Compose dev/demo bundle, full-stack E2E tests, final project documentation.
- **Dependencies:** Phase 12 approved.
- **Implementation Tasks:** Enable `VITE_DATA_SOURCE=api`, verify end-to-end Playwright flows against live FastAPI + PostgreSQL, run OWASP-aligned input/auth/RBAC checks, benchmark standard laptop memory/latency, finalize `README.md` and Phase 13 report.
- **Deliverables:** Integrated full-stack TradeSure AI platform, Docker Compose setup, final test reports, Phase 13 completion report.
- **Acceptance Criteria:** All frontend E2E workflows pass unchanged against real backend; synthetic dataset reconciliation accuracy verified; zero critical security findings.
- **Testing Requirements:** Full Vitest + Pytest + Playwright E2E + security regression suite.
- **Approval Requirements:** Final project owner acceptance.

# 04 — Screen-by-Screen Specification (All 25 Screens)

Every screen below defines its complete functional, UI, data, state, responsiveness, accessibility, and acceptance contract. All monetary figures in mock specifications use Indian Cash-Equity (`INR`), `T+1` settlement conventions, and clearly labeled simulated demo data.

---

## Screen 1: Login (`/login`)
- **Classification:** Standalone Public Page.
- **Objective:** Authenticate (simulate in Phases 2–7) an operations team member and initialize role-based workspace context.
- **Authorized Roles:** Public (unauthenticated); redirects authenticated users to `/dashboard`.
- **Main Information Displayed:** TradeSure AI brand mark, tagline, simulated demo notice banner, email/password form, and quick-select demo persona cards (Vishal Khairnar, Yuvraj Vikhe, Akanksha Naik, Sameer Jadhav, Athrv Chavan).
- **Layout Structure:** Centered single-column institutional card (`440px` max width) on `#F4F6F8` canvas with subtle Deep Navy header strip and right/bottom simulated-environment disclaimer.
- **Required Components:** BrandHeader, LoginForm (React Hook Form + Zod), DemoPersonaSelector, SimulatedEnvironmentAlert.
- **Buttons & Actions:** `Sign In`, `Select Demo Account` (one-click role fill), `Toggle Password Visibility`.
- **Search & Filtering:** None.
- **Entry / Exit Points:** Entry: root `/` when unauthenticated, session expiry, sign out. Exit: `/dashboard` on success.
- **Required Mock Data:** 5 official team member `User` records with role, title, and demo status flag.
- **States:**
  - *Loading:* Disabled submit button with inline spinner (`Signing in...`).
  - *Empty:* N/A (demo persona list always seeded).
  - *Error:* Inline field validation errors or `Invalid demo credentials` alert banner.
  - *Success:* Toast confirmation + immediate navigation to `/dashboard`.
- **Responsive Behavior:** Full-width padded card on mobile (`<640px`); centered fixed-width card on tablet/desktop.
- **Accessibility:** Semantic `<main>`, labeled `<input>` fields, `aria-invalid` + `aria-describedby` error links, keyboard Enter submit.
- **Acceptance Criteria:** User can sign in via any of the 5 demo personas; active role persists across page refresh in simulated session storage; unauthorized credentials display clear validation feedback.

---

## Screen 2: Dashboard (`/dashboard`)
- **Classification:** Standalone Page.
- **Objective:** Provide a role-tailored operational command center for T+1 settlement readiness, open breaks, SLA urgency, and pending approvals.
- **Authorized Roles:** All 4 roles (sections adapt to role).
- **Main Information Displayed:** 4 dense KPI summary strips (Total Trades Today, STP Match Rate %, Open Exceptions & Exposure INR, Pending Approvals / T+1 At-Risk), Exception Aging & Category Chart, T+1 Cutoff Countdown Panel, Priority Exceptions Table (top 6 urgent cases), Recent Activity Timeline.
- **Layout Structure:** Compact top KPI strip (4 equal columns) → 2-column main grid (65% Urgent Exceptions Table + SLA Chart / 35% T+1 Deadlines & Role Action Queue).
- **Required Components:** MetricSummaryTile, TPlusOneCountdownBar, ExceptionTrendChart (Recharts), CompactDataTable, ActivityFeedList.
- **Buttons & Actions:** `Upload Confirmation`, `Run Batch Match`, `Review Queue`, row click to `/exceptions/:caseId`, `View All Approvals`.
- **Search & Filtering:** Quick timeframe toggle (`Today T`, `T+1 Settlement`, `Last 7 Days`) and Desk/Counterparty filter.
- **Entry / Exit Points:** Entry: Login, sidebar `Overview`. Exit: `/documents`, `/matching`, `/exceptions/:caseId`, `/approvals`, `/reports`.
- **Required Mock Data:** Trade batch stats, 12+ seeded exceptions with INR exposure, SLA timestamps, recent audit events.
- **States:**
  - *Loading:* Skeleton KPI tiles and 5-row table skeleton.
  - *Empty:* `No open exceptions for selected window — STP 100%` calm confirmation card.
  - *Error:* Inline retry banner if mock/API dashboard query fails.
  - *Success:* Crisp tabular metrics rendered with `tabular-nums`.
- **Responsive Behavior:** 4-col KPI → 2x2 on tablet → 1-col stack on mobile; table switches to horizontal scroll with sticky ID column.
- **Accessibility:** Headings hierarchy `h1`→`h2`, SVG chart `aria-label` + summary table toggle, status badges include text/icon alongside color.
- **Acceptance Criteria:** KPI totals reconcile accurately with Trade Book and Exception Queue mock counts; Supervisor sees Pending Approvals prominent; Analyst sees My Assigned Cases prominent; Auditor sees read-only notice.

---

## Screen 3: Trade Book (`/trades`)
- **Classification:** Standalone Page.
- **Objective:** Search, inspect, and track all internal OMS cash-equity trades alongside match and settlement readiness statuses.
- **Authorized Roles:** Analyst, Supervisor, Admin, Auditor (read-only).
- **Main Information Displayed:** Trade ID, Trade Date (`T`), Settlement Date (`T+1`), Security Name & Symbol, ISIN, Side (`BUY`/`SELL`), Quantity, Execution Price (`INR`), Gross Value (`INR`), Counterparty, OMS Batch ID, Confirmation Version, Match Status, SSI Status.
- **Layout Structure:** Page header with batch summary → multi-facet filter toolbar → high-density TanStack Table (`42px` row height) → pagination bar.
- **Required Components:** FilterToolbar, FinancialDataTable, StatusBadge, CurrencyCell (`tabular-nums`), BatchSelectorDropdown, ExportCsvButton.
- **Buttons & Actions:** `Run Match on Selected`, `Export CSV`, row click → `/trades/:tradeId`, quick preview icon.
- **Search & Filtering:** Search by Trade ID, ISIN, Symbol, Broker Ref; filters for Match Status, Settlement Status, Counterparty, Buy/Sell, Date Range, Batch.
- **Entry / Exit Points:** Entry: Sidebar `Trade Book`, Dashboard links. Exit: `/trades/:tradeId`, `/matching`, `/settlement`.
- **Required Mock Data:** 25+ realistic Indian equity trades (Reliance Industries, TCS, Infosys, HDFC Bank, ICICI Bank, ITC, SBI, etc.) across all match/settlement states.
- **States:**
  - *Loading:* 10-row table skeleton preserving column widths.
  - *Empty:* `No trades match current filters` with `Reset Filters` button.
  - *Error:* Non-blocking error alert with `Retry Fetch`.
  - *Success:* Sorted, right-aligned numeric financial grid.
- **Responsive Behavior:** Secondary columns (`Batch ID`, `ISIN`) collapse at `<1024px`; sticky `Trade ID` + `Match Status` columns on mobile scroll.
- **Accessibility:** `<table>` semantics with `aria-sort` on sortable headers, keyboard row focus & Enter navigation.
- **Acceptance Criteria:** Numeric columns right-aligned with `tabular-nums`; INR formatted via `en-IN` grouping; multi-filter combinations update URL query params.

---

## Screen 4: Trade Details (`/trades/:tradeId`)
- **Classification:** Nested Detail Page.
- **Objective:** Serve as the single authoritative record for a trade, unifying OMS data, linked documents, field comparison, SSI readiness, version history, and audit trail.
- **Authorized Roles:** All 4 roles (mutations hidden for Admin/Auditor).
- **Main Information Displayed:** Persistent Trade Summary Header (Trade ID, ISIN, Side, Qty, Price, Gross INR, T+1 Countdown, Match & SSI badges) + 5 nested tabs: `Overview & Passport`, `Field Comparison`, `Settlement Readiness`, `Version History`, `Audit Timeline`.
- **Layout Structure:** Sticky entity header strip → horizontal tab bar → tab workspace (2-column detail grid on Overview).
- **Required Components:** EntityHeaderBar, TabNavigation, EvidencePassportCard, TradeComparisonMatrix (Screen 11), SettlementThreeWayPanel (Screen 12), VersionTimelinePanel (Screen 17), AuditTimelineList.
- **Buttons & Actions:** `Compare Confirmation`, `Check SSI`, `Open Linked Exception`, `Upload Revised Confirmation`, `View Source Document`.
- **Search & Filtering:** Tab-level filter on Audit Timeline (All / System / User Actions).
- **Entry / Exit Points:** Entry: Trade Book row, Exception Case link, Global Search. Exit: `/exceptions/:caseId`, `/documents`, `/extraction-review/:docId`.
- **Required Mock Data:** Complete `Trade`, linked `Document`(s), `ConfirmationVersion`(s), `MatchingResult`, `SettlementReadinessResult`, `ExceptionCase` (if broken), `AuditEvent` array.
- **States:**
  - *Loading:* Header skeleton + tab content skeleton.
  - *Empty:* Unknown `:tradeId` renders `Trade Record Not Found` with link back to `/trades`.
  - *Error:* Failed sub-resource banner per tab without crashing whole page.
  - *Success:* All linked entities synchronized on one page.
- **Responsive Behavior:** Tabs scroll horizontally on mobile; 2-column cards stack vertically `<768px`.
- **Accessibility:** ARIA `tablist` / `tab` / `tabpanel` with arrow-key tab switching.
- **Acceptance Criteria:** Clicking any Evidence link opens Document Preview with exact page/cell citation; navigating between tabs preserves URL query `?tab=`.

---

## Screen 5: Document Center (`/documents`)
- **Classification:** Standalone Page.
- **Objective:** Central repository for all incoming broker confirmations across PDF, Excel, CSV, Email, Chat, FIX, SWIFT, and XML formats.
- **Authorized Roles:** Analyst, Supervisor, Admin (read-only), Auditor (read-only).
- **Main Information Displayed:** Document ID, File Name, Source Channel, Format Badge (`PDF`, `XLSX`, `CSV`, `FIX`, `SWIFT`, `XML`, `EML`, `CHAT`), Counterparty, Broker Ref, Version (`v1`, `v2`), Extraction Status, Confidence %, Linked Trade ID, Uploaded By, Timestamp.
- **Layout Structure:** Header with `Upload Confirmation` CTA → Status summary pills (All, Needs Review, Duplicate Suspected, Failed, Verified) → Filter bar → Document Table + Slide-over Preview Drawer.
- **Required Components:** DocumentTable, FormatTag, ConfidenceMeter, StatusPill, DocumentUploadDialog (Screen 6), DocumentPreviewDrawer (Screen 7).
- **Buttons & Actions:** `Upload Document`, `Preview`, `Open Extraction Review`, `Retry Processing`, `Mark Duplicate / Link Amendment`, `Download Sample`.
- **Search & Filtering:** Search filename, Document ID, Broker Ref; filter by Format, Processing Status, Counterparty, Date.
- **Entry / Exit Points:** Entry: Sidebar `Document Center`, Dashboard CTA. Exit: Screen 6 modal, Screen 7 drawer, `/extraction-review/:docId`, `/trades/:tradeId`.
- **Required Mock Data:** 15+ multi-format mock documents covering clean PDFs, low-confidence scanned PDF, corrupted PDF failure, duplicate CSV, revised `v2` XML/PDF, FIX/SWIFT samples.
- **States:**
  - *Loading:* Table skeleton.
  - *Empty:* `No broker documents uploaded yet` with primary `Upload Document` CTA.
  - *Error:* Processing failure rows highlighted cleanly with diagnostic tooltip & Retry action.
  - *Success:* Live status transition when new mock document is uploaded.
- **Responsive Behavior:** Drawer becomes full-screen modal sheet on `<768px`.
- **Accessibility:** Keyboard-accessible row actions menu, descriptive file-type labels.
- **Acceptance Criteria:** Clicking `Preview` opens Screen 7 drawer without leaving `/documents`; uploading via Screen 6 appends document and simulates async extraction state progression.

---

## Screen 6: Document Upload (`/documents` Modal Dialog)
- **Classification:** Modal Dialog (triggered from Document Center or Dashboard).
- **Objective:** Allow analysts/supervisors to ingest new broker confirmation files or load curated multi-format sample payloads.
- **Authorized Roles:** Analyst, Supervisor.
- **Main Information Displayed:** Drag-and-drop file zone, accepted formats list (`.pdf`, `.xlsx`, `.csv`, `.xml`, `.eml`, `.txt`, `.fix`), Counterparty selector, Document Type (`Confirmation`, `Amendment`, `Settlement Notice`), Optional Linked Trade ID, Simulated Sample Preset Picker.
- **Layout Structure:** `560px` modal dialog with dropzone, metadata form fields, duplicate pre-check warning slot, and footer action bar.
- **Required Components:** ModalDialog, FileDropzone, SelectInput, SimulatedSampleSelector, ValidationAlert, UploadProgressBar.
- **Buttons & Actions:** `Select File`, `Load Demo Sample`, `Cancel`, `Upload & Process`.
- **Search & Filtering:** Searchable Counterparty & Trade ID dropdowns.
- **Entry / Exit Points:** Entry: Document Center / Dashboard `Upload` button. Exit: closes back to Document Center or routes directly to `/extraction-review/:docId`.
- **Required Mock Data:** 4 pre-built simulated upload presets (e.g., Reliance `v2` Revised PDF, Low-Confidence Scan, Duplicate Confirmation, Clean TCS FIX message).
- **States:**
  - *Loading:* Upload + simulated extraction progress bar (`Uploading → Parsing → Extracting Fields`).
  - *Empty:* Dropzone idle prompt with file size (`<= 25 MB`) and allowed extension rules.
  - *Error:* Unsupported file extension, empty file, or simulated parse error banner.
  - *Success:* `Document DOC-2026-019 processed` toast + `Go to Extraction Review` button.
- **Responsive Behavior:** Full-width bottom/center dialog on mobile.
- **Accessibility:** Focus trap inside modal, `Escape` to close, `<input type="file">` accessible via button.
- **Acceptance Criteria:** Rejects invalid file types client-side via Zod validation; detects duplicate filename/hash mock trigger and displays duplicate warning before overwrite.

---

## Screen 7: Document Preview (Contextual Drawer / Split Pane)
- **Classification:** Contextual Slide-Over Drawer (Document Center) and Left Split Pane (Extraction Review).
- **Objective:** Inspect original source document content alongside extracted coordinates/cells/raw tags for zero-guesswork verification.
- **Authorized Roles:** All 4 roles.
- **Main Information Displayed:** Document header (ID, filename, format, version, checksum), interactive viewer adapted to format (highlighted PDF page mockup / tabular Excel-CSV grid with active cell highlight / syntax-formatted FIX-SWIFT-XML viewer), zoom & page controls.
- **Layout Structure:** Sticky viewer toolbar (page switcher, zoom, highlight toggle) + scrollable document canvas.
- **Required Components:** DocumentViewerToolbar, PdfCanvasPreview, TabularGridPreview, StructuredMessagePreview, BoundingHighlightBox.
- **Buttons & Actions:** `Zoom In/Out`, `Prev/Next Page`, `Jump to Cited Field`, `Open Full Extraction Review`, `Close`.
- **Search & Filtering:** Find text / tag inside structured text preview.
- **Entry / Exit Points:** Entry: Document Center `Preview`, Extraction Review split pane, Evidence Passport citation click anywhere in app. Exit: Close drawer or navigate to `/extraction-review/:docId`.
- **Required Mock Data:** Per-document simulated render pages, cell coordinates (e.g. `Sheet1!D14`), FIX tag-value pairs, and highlight coordinates matching `TradeEvidence`.
- **States:**
  - *Loading:* Document viewer placeholder with page spinner.
  - *Empty:* `No renderable preview for corrupted document` with raw metadata display.
  - *Error:* Render failure card with `Download Original Mock Sample` fallback.
  - *Success:* Clicking any field in Evidence Passport scrolls/highlights corresponding region in preview.
- **Responsive Behavior:** 50% width drawer on desktop, 100% modal sheet on mobile.
- **Accessibility:** High-contrast highlight outline (not color-only—dashed border + label badge), keyboard zoom shortcuts.
- **Acceptance Criteria:** Clicking a field citation highlights the exact source text/cell/tag referenced in its `TradeEvidence` record.

---

## Screen 8: Extraction Review (`/extraction-review` & `/extraction-review/:docId`)
- **Classification:** Standalone Split-Screen Workbench.
- **Objective:** Review, verify, or correct extracted trade fields using the **Trade Evidence Passport** before sending records into Trade Matching.
- **Authorized Roles:** Analyst, Supervisor, Auditor (read-only).
- **Main Information Displayed:** Left queue/document selector or split Document Preview (Screen 7) ↔ Right structured Extraction Form showing each `ExtractedTradeField` (Field Name, Extracted Value, Confidence %, Source Reference e.g. `Page 1 • Line 14` or `Cell E8`, Verbatim Raw Snippet, Extraction Version, Verification Status: `Verified` / `Needs Review` / `Edited`).
- **Layout Structure:** Top doc bar (`Approve & Send to Matching`) → 50/50 resizable split workbench (Left: Source Preview; Right: Field Evidence Cards & Editable Inputs).
- **Required Components:** SplitPaneLayout, EvidenceFieldRow, ConfidenceBadge, VerificationToggle, InlineCorrectionInput, AuditReasonInput.
- **Buttons & Actions:** `Verify Field`, `Edit Value (with Reason)`, `Verify All High-Confidence`, `Flag Low-Confidence`, `Mark Ready for Matching`, `Reject Document`.
- **Search & Filtering:** Queue filter (`Needs Review`, `Low Confidence < 80%`, `All Extracted`).
- **Entry / Exit Points:** Entry: Sidebar `Extraction Review`, Document Center action. Exit: `/matching` or `/documents`.
- **Required Mock Data:** Extracted field arrays with varied confidence scores (e.g., `99%` symbol vs `62%` OCR price requiring manual check), verbatim raw text, and source coordinates.
- **States:**
  - *Loading:* Split skeleton (left page block + right field rows).
  - *Empty:* `All documents verified — no extractions pending review`.
  - *Error:* Validation error if analyst edits value without providing correction reason.
  - *Success:* Document transitions to `EXTRACTED_VERIFIED`; green verified pill + audit log entry created.
- **Responsive Behavior:** Side-by-side `>=1024px`; stacked collapsible preview above fields on tablet/mobile.
- **Accessibility:** Tab order moves logically across fields; confidence levels communicated with text (`High 98%`, `Low 64%`) plus icon.
- **Acceptance Criteria:** Clicking any field focuses its citation in the left preview pane; manual correction updates extracted value while preserving `originalExtractedText` in Evidence Passport.

---

## Screen 9: Trade Matching (`/matching`)
- **Classification:** Standalone Page.
- **Objective:** Select internal OMS trade batches and verified broker confirmations to execute deterministic matching runs and view historical matching batches.
- **Authorized Roles:** Analyst, Supervisor, Auditor (read-only).
- **Main Information Displayed:** Active OMS Batch Selector (e.g., `OMS-NSE-20261210-A`), Eligible Verified Confirmations checklist, Active Matching Tolerance Summary (`Price Tol: INR 0.05`, `Qty Tol: 0`, `Date Tol: 0 days`), Previous Matching Runs Table (Run ID, Timestamp, Matched, Mismatched, Unmatched, Ambiguous, Executed By).
- **Layout Structure:** Top batch execution panel (2 columns: OMS Batch + Confirmation Pool + Rule Summary) → Bottom Matching Runs History Table.
- **Required Components:** BatchSelectionCard, ToleranceSummaryChip, RunMatchingButton, MatchingHistoryTable.
- **Buttons & Actions:** `Run Deterministic Matching`, `Select All Verified Docs`, `Inspect Run Results`, `View Rules (Settings)`.
- **Search & Filtering:** Filter historical runs by Date, Status, Executed By.
- **Entry / Exit Points:** Entry: Sidebar `Trade Matching`, Extraction Review completion. Exit: Screen 10 (`/matching/runs/:runId`).
- **Required Mock Data:** 3 OMS batches (`Morning`, `Midday`, `EOD`), 4+ completed mock matching runs, deterministic tolerance configuration.
- **States:**
  - *Loading:* Running indicator with deterministic stage progress (`Normalizing → Key Matching → Field Diff → Scoring`).
  - *Empty:* `Select an OMS batch and at least one verified confirmation to run matching`.
  - *Error:* Alert if batch contains unverified low-confidence documents blocking auto-match.
  - *Success:* Navigates or expands straight into Matching Results (Screen 10).
- **Responsive Behavior:** Top 2-column setup stacks vertically on `<900px`.
- **Accessibility:** Checkboxes properly labeled with `aria-checked`, live status announcement (`aria-live="polite"`) when run completes.
- **Acceptance Criteria:** Running matching against seeded batch computes exact counts for Matched, Mismatched, Unmatched, Duplicate, and Ambiguous candidates.

---

## Screen 10: Matching Results (`/matching/runs/:runId`)
- **Classification:** Nested Result View inside Trade Matching.
- **Objective:** Inspect categorized outcomes of a matching run—separating clean STP matches from breaks, missing records, and ambiguous candidate pairs.
- **Authorized Roles:** Analyst, Supervisor, Auditor (read-only).
- **Main Information Displayed:** Run summary header (Total Compared, Clean Matched, Mismatched, Missing Confirmation, Missing OMS, Ambiguous Candidates) + tabbed result table showing Trade ID, Document ID, Counterparty, Security, Primary Break Summary, Exposure (`INR`), Candidate Count, Action.
- **Layout Structure:** Summary KPI bar → Outcome Category Tabs (`All`, `Mismatched`, `Ambiguous`, `Unmatched`, `Clean Matched`) → Results Table.
- **Required Components:** OutcomeCategoryTabs, MatchResultTable, BreakTag, CandidateScoreBadge, QuickCompareTrigger.
- **Buttons & Actions:** `Compare Fields` (Screen 11), `Select Candidate Match`, `Create / Open Exception Case`, `Verify SSI Readiness` (Screen 12).
- **Search & Filtering:** Filter by Category Tab, Counterparty, Security, Exposure threshold.
- **Entry / Exit Points:** Entry: Screen 9 run execution or history row. Exit: Screen 11 Trade Comparison, `/trades/:tradeId`, `/exceptions/:caseId`.
- **Required Mock Data:** Results covering clean STP trades, Reliance `INR 5` price break, quantity break, missing confirmation, missing OMS trade, and 2-candidate ambiguous trade.
- **States:**
  - *Loading:* Summary cards + table skeleton.
  - *Empty:* Category tab with `0` items shows calm message (e.g., `No ambiguous candidates in this run`).
  - *Error:* Missing `runId` shows fallback link to `/matching`.
  - *Success:* Cleanly isolates broken items without forcing clean matches into exception workflow.
- **Responsive Behavior:** Horizontal scroll table with sticky Trade/Doc columns on small screens.
- **Accessibility:** Tab panels follow ARIA tab pattern; difference badges show both text and color.
- **Acceptance Criteria:** Clean matched trades show `STP Ready` badge and do NOT generate exception cases; ambiguous rows allow inspecting candidate scores in Trade Comparison.

---

## Screen 11: Trade Comparison (`/trades/:tradeId?tab=comparison` or `/matching/runs/:runId/compare/:matchId`)
- **Classification:** Nested Split View / Contextual Comparison Panel.
- **Objective:** Provide a crystal-clear side-by-side field-by-field comparison between Internal OMS Record, Broker Confirmation (with Evidence Passport), and Candidate Matches.
- **Authorized Roles:** Analyst, Supervisor, Auditor (read-only).
- **Main Information Displayed:** Header comparing `Internal OMS ID` vs `Broker Doc ID (Version)` + Comparison Matrix (Field Name, Internal OMS Value, Broker Confirmation Value, Variance / Delta e.g. `+INR 5.00 / share (+INR 5,000.00)`, Tolerance Rule, Field Status: `MATCH` / `MISMATCH` / `MISSING`, Evidence Link) + Candidate Switcher (when ambiguous).
- **Layout Structure:** Comparison header with trade value impact callout → Side-by-side matrix table → Bottom Evidence citation preview strip.
- **Required Components:** ComparisonMatrixTable, DeltaHighlightCell, CandidateSelectorTabs, EvidencePopoverTrigger, ActionFooterBar.
- **Buttons & Actions:** `Inspect Source Evidence` (opens Screen 7), `Confirm Selected Candidate`, `Raise / Open Exception Case`, `Proceed to SSI Check`.
- **Search & Filtering:** Toggle `Show All Fields` vs `Show Discrepancies Only`.
- **Entry / Exit Points:** Entry: Matching Results `Compare Fields`, Trade Details `Field Comparison` tab, Exception Case Details. Exit: `/exceptions/:caseId`, `/settlement`, Screen 7 drawer.
- **Required Mock Data:** Exact Reliance Industries example (`Qty: 1,000`, `OMS Price: INR 1,500.00`, `Broker Price: INR 1,505.00`, `Delta: INR 5.00/share`, `Gross Impact: INR 5,000.00`), plus multi-candidate mock pair.
- **States:**
  - *Loading:* Matrix row skeletons.
  - *Empty:* `No confirmation linked to compare` (for missing-doc trades) with `Upload Confirmation` shortcut.
  - *Error:* Comparison calculation error alert with manual inspect fallback.
  - *Success:* Exact discrepancies visually highlighted with red/amber status chip + numeric variance.
- **Responsive Behavior:** 3-column comparison collapses to stacked field cards (`OMS` vs `Broker`) on mobile `<640px`.
- **Accessibility:** Cell variances announced cleanly (`Price mismatch: OMS 1,500.00 vs Broker 1,505.00, difference +5.00`).
- **Acceptance Criteria:** `Show Discrepancies Only` accurately filters to mismatched/missing rows; Evidence click opens exact citation in preview.

---

## Screen 12: Settlement Readiness (`/settlement`)
- **Classification:** Standalone Page (plus embedded tab in Trade Details).
- **Objective:** Execute and review **Three-Way Settlement Readiness** comparing Broker Confirmation ↔ Internal OMS ↔ Approved Standing Settlement Instructions (SSI).
- **Authorized Roles:** Analyst, Supervisor, Auditor (read-only).
- **Main Information Displayed:** T+1 Settlement Readiness summary (Ready %, Blocked by Economic Break, Blocked by SSI Mismatch, Missing SSI), Trade Readiness Queue, and **Three-Way Matrix Panel** (Custodian BIC, DP ID, Client ID / Beneficiary Account, Clearing Member ID, Settlement Mode `DVP`, Cash Account masked `XXXX-4821`).
- **Layout Structure:** Top readiness metrics → Split master-detail: Left Trade Settlement Queue / Right Three-Way Comparison Card.
- **Required Components:** ReadinessKpiStrip, SettlementQueueTable, ThreeWaySsiMatrix, MaskedAccountDisplay, TPlusOneDeadlineChip.
- **Buttons & Actions:** `Re-Validate SSI`, `Open SSI Master (Read-Only / Admin)`, `Flag SSI Exception`, `Mark Readiness Verified`.
- **Search & Filtering:** Search Trade ID / Counterparty; filter by Readiness Status (`READY`, `SSI_MISMATCH`, `PENDING_MATCH`, `HOLD`).
- **Entry / Exit Points:** Entry: Sidebar `Settlement Readiness`, Trade Details `Settlement` tab, Matching Results. Exit: `/exceptions/:caseId`, `/counterparties/ssi`.
- **Required Mock Data:** Approved SSI records with masked accounts, matching trades (`SETTLEMENT_READY`), and intentional SSI break scenario (e.g., Broker confirmation lists stale DP ID `IN300183` instead of approved `IN301549`).
- **States:**
  - *Loading:* Queue + matrix skeleton.
  - *Empty:* `No trades pending settlement validation`.
  - *Error:* `Approved SSI missing for Counterparty` diagnostic alert linking to Admin SSI setup.
  - *Success:* Green `3-Way Settlement Ready` badge for aligned trades.
- **Responsive Behavior:** Master-detail becomes list → drawer/detail stack below `1024px`.
- **Accessibility:** Sensitive masked strings read clearly; 3-way column headers use `scope="col"`.
- **Acceptance Criteria:** Any divergence between Broker SSI, OMS SSI, and Approved SSI is flagged immediately and blocks `SETTLEMENT_READY` status.

---

## Screen 13: Exception Queue (`/exceptions`)
- **Classification:** Standalone Page.
- **Objective:** Central triage queue of all trade breaks, missing confirmations, duplicate documents, and SSI mismatches ordered by deadline-aware risk priority.
- **Authorized Roles:** Analyst, Supervisor, Admin (summary read), Auditor (read-only).
- **Main Information Displayed:** Exception ID, Priority Badge (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW` + numeric Risk Score `0–100`), Break Category, Trade ID & Security, Financial Exposure (`INR`), Settlement Deadline (`T+1` remaining time / Overdue badge), Assigned Analyst, Case Status, Last Updated.
- **Layout Structure:** Queue KPI bar (Critical, Overdue, Unassigned, Total INR Exposure) → Multi-filter & sort bar → Dense operational grid → Quick-assign & bulk filter controls.
- **Required Components:** ExceptionQueueTable, PriorityScoreBadge, SlaCountdownCell, AssigneeAvatarChip, FilterToolbar.
- **Buttons & Actions:** `Assign to Me`, `Assign Analyst` (Supervisor), `Open Case` (`/exceptions/:caseId`), `Export Queue`.
- **Search & Filtering:** Search Exception ID, Trade ID, Security, Broker; filter by Priority, Category, Status, Assignee (`Unassigned`, team member), Overdue Only.
- **Entry / Exit Points:** Entry: Sidebar `Exception Queue`, Dashboard urgent table, Matching Results. Exit: `/exceptions/:caseId`, `/exceptions/assigned`.
- **Required Mock Data:** 12+ seeded exceptions spanning all required scenarios (Price mismatch, Qty mismatch, Date mismatch, Counterparty mismatch, Wrong SSI, Duplicate doc, Missing doc, Ambiguous match, Overdue, Pending approval, Rejected, Resolved).
- **States:**
  - *Loading:* 8-row skeleton table.
  - *Empty:* `No exceptions match your active filters`.
  - *Error:* Queue load error banner with retry.
  - *Success:* Default sorted by `Priority Score DESC`, `SLA Deadline ASC`.
- **Responsive Behavior:** Sticky Priority + Exception ID columns on smaller viewports.
- **Accessibility:** Priority conveyed via text (`CRITICAL • 94`), icon, and badge color; keyboard row selection.
- **Acceptance Criteria:** Overdue T+1 cases surface at top with explicit `OVERDUE` indicator; Supervisor can reassign cases inline; Auditor sees no mutation buttons.

---

## Screen 14: My Assigned Cases (`/exceptions/assigned`)
- **Classification:** Nested Filtered Workspace Route.
- **Objective:** Give Operations Analysts and Supervisors a distraction-free personal workbench showing cases owned by the logged-in user, grouped by urgency.
- **Authorized Roles:** Analyst, Supervisor.
- **Main Information Displayed:** Personal workload summary (Assigned Count, Due Before Cutoff Today, Pending Supervisor Approval, Returned/Rejected), personal case table/cards with next recommended step.
- **Layout Structure:** Personal header strip → Status filter pills (`Action Required by Me`, `Waiting on Broker`, `Pending Approval`, `Returned`) → Dense case table.
- **Required Components:** WorkloadSummaryBar, StatusSegmentTabs, ExceptionQueueTable (reused component with `scope="assigned"`).
- **Buttons & Actions:** `Open Case`, `Submit for Approval`, `Request Broker Clarification`, `Unassign / Escalate`.
- **Search & Filtering:** Search within own cases; filter by status segment and priority.
- **Entry / Exit Points:** Entry: Sidebar `My Assigned Cases`, Dashboard `My Cases`. Exit: `/exceptions/:caseId`.
- **Required Mock Data:** Cases specifically assigned to Yuvraj Vikhe (`ANA-01`), Akanksha Naik (`ANA-02`), and escalated to Vishal Khairnar (`SUP-01`).
- **States:**
  - *Loading:* Skeleton rows.
  - *Empty:* `You have no active assigned exceptions` with link to `Pick up from Exception Queue`.
  - *Error:* Standard inline error banner.
  - *Success:* Live badge count in sidebar matches active assigned count.
- **Responsive Behavior:** Adapts cleanly to mobile cards `<640px`.
- **Accessibility:** Segment tabs keyboard-navigable with accurate counts.
- **Acceptance Criteria:** Switching demo user between Yuvraj Vikhe and Akanksha Naik immediately updates the personal case list and sidebar badge count.

---

## Screen 15: Exception Case Details (`/exceptions/:caseId`)
- **Classification:** Nested Detail Page.
- **Objective:** Full investigation and resolution workspace for a single exception case—combining discrepancy details, Risk Priority breakdown, Trade Evidence Passport, connected AI Investigation, broker communication draft, and Maker-Checker approval submission.
- **Authorized Roles:** Analyst, Supervisor, Auditor (read-only).
- **Main Information Displayed:** Case Header (Case ID, Priority Score & SLA Countdown, Exposure INR, Status, Assignee) + Left/Main Workspace (Discrepancy Comparison Summary, Linked Evidence Citations, Risk Factor Breakdown, Broker Communication Draft, Case Notes & Activity History) + Right/Tabbed **AI Investigation Panel** (Screen 16).
- **Layout Structure:** Case Banner → 2-column investigation layout (60% Evidence, Notes & Action Form / 40% Connected AI Investigation Panel).
- **Required Components:** CaseHeaderBar, RiskBreakdownCard, ComparisonSnippet, EvidenceCitationList, BrokerCommunicationComposer, CorrectiveActionForm, EmbeddedAIInvestigationPanel (Screen 16), CaseTimeline.
- **Buttons & Actions:** `Run / Refresh AI Investigation`, `Draft Broker Clarification`, `Submit Corrective Action for Approval`, `Reverify with Revised Doc`, `Approve / Reject` (Supervisor inline shortcut or link to `/approvals`), `Add Note`.
- **Search & Filtering:** Filter case timeline (`All`, `Notes`, `System`, `Approvals`).
- **Entry / Exit Points:** Entry: Exception Queue, My Assigned Cases, Trade Details, Dashboard. Exit: `/approvals`, `/trades/:tradeId`, `/documents`.
- **Required Mock Data:** Full case payload including `RiskAssessment` factors, `AIInvestigation` output, `RecommendedAction`, `Approval` history (including a rejected-then-revised example), and audit timeline.
- **States:**
  - *Loading:* 2-column detail skeleton.
  - *Empty:* Invalid `:caseId` shows `Exception Case Not Found`.
  - *Error:* Submission validation errors (e.g., submitting corrective action without justification or selected action type).
  - *Success:* Submitting action transitions status to `PENDING_APPROVAL` and creates entry in Supervisor Approval Queue.
- **Responsive Behavior:** 2-column workspace stacks cleanly below `1100px`.
- **Accessibility:** Clear form fieldsets, focus management on action submission, non-color status tags.
- **Acceptance Criteria:** Analyst cannot self-approve their own corrective action; Auditor sees strictly read-only view; all evidence links open source preview.

---

## Screen 16: AI Investigation (`/investigation` & Embedded Case Panel)
- **Classification:** Contextual Panel inside Exception Case Details / Trade Details + Case-Anchored Hub at `/investigation`.
- **Objective:** Deliver explainable, evidence-cited AI root-cause analysis, financial impact explanation, historical precedent lookup, and structured corrective-action recommendations—with safe manual fallback.
- **Authorized Roles:** Analyst, Supervisor, Auditor (read-only).
- **Main Information Displayed:** Case Selector Header (when opened from sidebar), Grounded Explanation Summary, Discrepancy Root-Cause Hypotheses, **Verified Evidence Citations** (linking directly to OMS fields & Document Evidence Passport), Similar Approved Historical Resolutions (Controlled Learning), Recommended Corrective Actions (with impact & risk), Confidence & Safety Guardrail Notice.
- **Layout Structure:** Context Bar (`Linked to EX-2026-001 • TRD-2026-0104`) → Structured Analysis Cards (Root Cause → Evidence Table → Historical Precedents → Recommended Actions) → Guided Q&A / Clarification Prompt (strictly scoped to current case context).
- **Required Components:** CaseContextBanner, AIExplanationCard, GroundedCitationChip, HistoricalPrecedentCard, RecommendedActionSelector, ManualFallbackBanner, GuardrailDisclaimer.
- **Buttons & Actions:** `Generate / Refresh Analysis`, `Adopt Recommendation into Action Form`, `Copy Broker Clarification Draft`, `Simulate AI Service Unavailable` (for demo resilience testing), `Switch to Manual Worksheet`.
- **Search & Filtering:** Case picker search when on `/investigation`.
- **Entry / Exit Points:** Entry: Embedded tab/panel in Screen 15 or Sidebar `AI Investigation`. Exit: Transfers selected action into Screen 15 `CorrectiveActionForm` or opens Screen 7 evidence preview.
- **Required Mock Data:** Structured `AIInvestigation` responses per key mock exception, historical resolution matches, and a simulated AI timeout/failure state.
- **States:**
  - *Loading:* Streaming-style structured card skeleton (`Analyzing OMS record and Trade Evidence Passport...`).
  - *Empty:* `Select an active trade or exception case to begin evidence-based investigation`.
  - *Error (AI Failure):* `AI Service Temporarily Unavailable` banner + automatic activation of **Manual Investigation Worksheet** with direct Evidence Passport links.
  - *Success:* Renders verified citations; never displays unverified/invented trade numbers.
- **Responsive Behavior:** Single-column scrollable panel inside drawers/mobile.
- **Accessibility:** Structured headings, clickable citation buttons with descriptive `aria-label`, clear human-approval notice.
- **Acceptance Criteria:** Every numeric claim in AI explanation matches mock OMS/Document data; clicking `Adopt Recommendation` populates the Corrective Action form without auto-approving or mutating trade records.

---

## Screen 17: Confirmation Version History (`/trades/:tradeId?tab=versions` & Document Drawer)
- **Classification:** Nested Tab inside Trade Details + Contextual Drawer from Document Center.
- **Objective:** Provide Confirmation Version Intelligence—comparing `v1`, `v2`, `v3+` confirmations, amendment reasons, and approval status without blindly trusting the newest document.
- **Authorized Roles:** All 4 roles.
- **Main Information Displayed:** Chronological Version Timeline (`v1 Original`, `v2 Amended`, etc.), Version Metadata (Uploaded At, Source Format, Hash, Amendment Reason, Verification/Approval Status, Active Authoritative Flag), Field-by-Field Diff Matrix (`v1` vs `v2` vs `Internal OMS`).
- **Layout Structure:** Vertical version selector timeline (left 30%) + Version Diff & Approval Card (right 70%).
- **Required Components:** VersionTimelineList, VersionDiffTable, ActiveVersionBadge, SupersededWarningBanner, ApprovalStatusTag.
- **Buttons & Actions:** `Compare v1 vs v2`, `Inspect Document Version` (Screen 7), `Propose v2 as Authoritative (Submit for Approval)`, `Reject Amendment`.
- **Search & Filtering:** Toggle `Show Changed Fields Only`.
- **Entry / Exit Points:** Entry: Trade Details `Version History` tab, Document Center version pill. Exit: Screen 7 Preview, `/approvals`.
- **Required Mock Data:** Multi-version Reliance/HDFC confirmation scenario where `v1` had price break `1505`, `v2` amended price to `1500` (resolving break) OR `v2` introduced an unauthorized SSI change requiring rejection.
- **States:**
  - *Loading:* Timeline + diff skeleton.
  - *Empty:* `Only one confirmation version (v1) received for this trade`.
  - *Error:* Diff comparison failure alert.
  - *Success:* Clear visual delta showing old value struck/muted → new value + OMS alignment indicator.
- **Responsive Behavior:** Timeline collapses to horizontal version pills above diff table on mobile.
- **Accessibility:** Diff additions/changes marked with explicit labels (`Changed from 1,505.00 to 1,500.00`), not color alone.
- **Acceptance Criteria:** Uploading/linking `v2` never automatically overwrites `v1` as authoritative until verified/approved.

---

## Screen 18: Supervisor Approval Queue (`/approvals`)
- **Classification:** Standalone Page (with Detail Review Drawer).
- **Objective:** Enforce **Maker-Checker human governance** by letting Operations Supervisors review, approve, or reject analyst-submitted corrective actions and resolution proposals.
- **Authorized Roles:** Supervisor (actionable Approve/Reject), Analyst (read-only view of own submissions), Auditor (read-only full history).
- **Main Information Displayed:** Approval ID, Case ID, Trade ID & Security, Action Type (`REQUEST_BROKER_AMENDMENT`, `ACCEPT_REVISED_CONFIRMATION`, `UPDATE_INTERNAL_OMS_NOTE`, `OVERRIDE_MINOR_FEE`, `HOLD_SETTLEMENT`), Exposure (`INR`), Requested By (Maker), Justification, Priority, SLA Remaining, Status (`PENDING`, `APPROVED`, `REJECTED`).
- **Layout Structure:** Summary Strip (Pending Decision, Critical SLA, Approved Today, Rejected) → Status Tabs → Queue Table + Right-Side Decision Review Drawer.
- **Required Components:** ApprovalQueueTable, ApprovalDecisionDrawer, EvidenceComparisonSummary, DecisionCommentInput, MakerCheckerGuardAlert.
- **Buttons & Actions:** `Review Decision`, `Approve Action` (Supervisor), `Reject with Reason` (Supervisor, mandatory comment), `Open Full Case`.
- **Search & Filtering:** Search Approval/Case/Trade ID; filter by Action Type, Maker, Status, Priority.
- **Entry / Exit Points:** Entry: Sidebar `Approval Queue`, Dashboard card, Case Details submission. Exit: `/exceptions/:caseId`, `/audit`.
- **Required Mock Data:** 3+ pending approvals, 2 approved items, 1 rejected approval with detailed supervisor rejection feedback.
- **States:**
  - *Loading:* Queue skeleton.
  - *Empty:* `No pending approvals in queue`.
  - *Error:* Rejecting without mandatory comment shows inline validation error; Maker attempting self-approval is blocked with clear governance message.
  - *Success:* Approving updates Case status, records Checker identity + timestamp in Audit Log, and updates Dashboard KPIs.
- **Responsive Behavior:** Review drawer becomes full-screen modal on `<900px`.
- **Accessibility:** Confirmation modal/step before irreversible Approve/Reject; clear Maker vs Checker identity labels.
- **Acceptance Criteria:** Analysts cannot see/trigger `Approve` or `Reject` controls; rejecting requires non-empty reason and returns case to `CHANGES_REQUESTED`.

---

## Screen 19: Counterparty Management (`/counterparties`)
- **Classification:** Nested Tab inside Counterparties & SSI (`/counterparties`).
- **Objective:** Maintain institutional broker/counterparty master profiles, risk tiers, escalation contacts, and matching rule mappings.
- **Authorized Roles:** Admin (full CRUD), Analyst/Supervisor/Auditor (read-only directory lookup).
- **Main Information Displayed:** Counterparty ID, Legal Name, Short Code (e.g., `KOTAK-INST`, `MOTILAL-EQ`, `ICICI-SEC`, `HDFC-SEC`), SEBI/Exchange Member Code (fictional), Risk Tier (`LOW`, `MEDIUM`, `HIGH`), Operations Contact Email/Desk, Active SSI Count, Open Break Count, Status.
- **Layout Structure:** Tab Header (`Counterparties` | `SSI Master`) → Search/Filter Toolbar → Counterparty Grid + Create/Edit Modal/Drawer.
- **Required Components:** CounterpartyTable, RiskTierBadge, CounterpartyFormModal, DeactivateConfirmDialog.
- **Buttons & Actions:** `Add Counterparty` (Admin), `Edit` (Admin), `View Linked SSIs`, `Toggle Active Status` (Admin).
- **Search & Filtering:** Search by Name/Code; filter by Risk Tier, Status (`ACTIVE`/`INACTIVE`).
- **Entry / Exit Points:** Entry: Sidebar `Counterparties & SSI`. Exit: Screen 20 (`SSI Master` tab filtered by counterparty).
- **Required Mock Data:** 6+ fictional institutional Indian equity broker counterparties with realistic codes and simulated ops contacts.
- **States:**
  - *Loading:* Table skeleton.
  - *Empty:* `No counterparties match filter`.
  - *Error:* Duplicate code validation or invalid email format in Admin form.
  - *Success:* Counterparty saved + audit event logged.
- **Responsive Behavior:** Horizontal table scroll + full-width modal form on mobile.
- **Accessibility:** Read-only users see clean detail view without disabled-button clutter; form labels properly bound.
- **Acceptance Criteria:** Only System Admin can create/edit/deactivate counterparties; changes immediately reflect in SSI and Trade filters.

---

## Screen 20: SSI Management (`/counterparties/ssi`)
- **Classification:** Nested Tab inside Counterparties & SSI.
- **Objective:** Manage approved Standing Settlement Instructions (SSIs) used as the ground-truth third leg of Three-Way Settlement Readiness.
- **Authorized Roles:** Admin (full CRUD), Analyst/Supervisor/Auditor (read-only with masked sensitive fields).
- **Main Information Displayed:** SSI ID, Counterparty, Market/Segment (`NSE/BSE Cash Equity`), Depository (`NSDL`/`CDSL`), Masked DP ID & Client ID (`IN30XXXX-XXXX4821`), Custodian Name & BIC, Clearing Member Code, Settlement Currency (`INR`), Effective Date, Approval Status (`APPROVED`, `DRAFT`, `EXPIRED`).
- **Layout Structure:** Tab Header → Counterparty filter + Search → SSI Master Table + Detail/Edit Drawer.
- **Required Components:** SsiMasterTable, MaskedAccountCell (with explicit reveal-audit toggle for authorized roles if permitted), SsiFormDrawer, EffectiveStatusBadge.
- **Buttons & Actions:** `Add Approved SSI` (Admin), `Edit / Supersede SSI` (Admin), `Inspect Full Details`, `Export Masked SSI Directory`.
- **Search & Filtering:** Filter by Counterparty, Depository (`NSDL`/`CDSL`), Status (`APPROVED`/`EXPIRED`).
- **Entry / Exit Points:** Entry: `Counterparties & SSI` second tab, Settlement Readiness link. Exit: `/settlement`.
- **Required Mock Data:** 8+ fictional masked SSI records aligned with mock counterparties and trades (including one intentionally superseded SSI for mismatch demos).
- **States:**
  - *Loading:* Table skeleton.
  - *Empty:* `No SSI records configured for selected counterparty`.
  - *Error:* Invalid DP ID / BIC format validation in Admin drawer.
  - *Success:* SSI update logged in Audit Trail and triggers re-evaluation hint in Settlement Readiness.
- **Responsive Behavior:** Detail drawer full-screen on mobile; masked identifiers wrap cleanly.
- **Accessibility:** Masked fields include screen-reader-friendly description (`Account ending in 4821`).
- **Acceptance Criteria:** Account numbers remain masked by default; unauthorized roles cannot edit SSI master.

---

## Screen 21: Reports (`/reports`)
- **Classification:** Standalone Page.
- **Objective:** Provide operational analytics, STP rates, exception root-cause breakdowns, counterparty break rankings, and SLA compliance metrics for leadership and audit review.
- **Authorized Roles:** All 4 roles (read + export).
- **Main Information Displayed:** Operational Summary Strip (STP Rate %, Avg Resolution Time, Total Value Protected INR, SLA Compliance %), 4 purposeful Recharts visualizations (Match vs Break Trend, Exceptions by Category, Counterparty Break Leaderboard, Resolution Turnaround by Priority), Exportable Summary Table.
- **Layout Structure:** Report Filter Bar (Date Range, Counterparty, Category) → KPI Summary → 2x2 Chart Grid → Detailed Breakdown Table.
- **Required Components:** ReportFilterBar, ChartCard (Recharts Bar/Line/Stacked charts—no decorative gauges), CounterpartyScorecardTable, ExportReportButtons (`CSV`, `JSON`).
- **Buttons & Actions:** `Apply Filters`, `Export CSV`, `Export JSON Summary`, `Drill Down to Exceptions`.
- **Search & Filtering:** Date range preset (`Today`, `7D`, `30D`), Counterparty, Exception Type.
- **Entry / Exit Points:** Entry: Sidebar `Reports`, Dashboard links. Exit: Filtered `/exceptions` drill-down.
- **Required Mock Data:** 14–30 day simulated operational trend series consistent with mock trades, counterparties, and exception outcomes.
- **States:**
  - *Loading:* Chart container skeletons with fixed aspect ratio.
  - *Empty:* `No operational records in selected date range`.
  - *Error:* Chart data aggregation fallback banner.
  - *Success:* Interactive tooltips displaying exact INR and count figures with `tabular-nums`.
- **Responsive Behavior:** 2x2 chart grid → 1-column stack on `<900px`.
- **Accessibility:** Every chart accompanied by accessible data table toggle or ARIA summary.
- **Acceptance Criteria:** Exporting CSV generates valid downloadable file from current filtered mock dataset; chart figures reconcile with visible breakdown table.

---

## Screen 22: Audit Log (`/audit`)
- **Classification:** Standalone Page (with Payload Inspection Drawer).
- **Objective:** Expose an immutable, chronological, filterable ledger of all user, system, document, matching, approval, and AI events for compliance and traceability.
- **Authorized Roles:** All 4 roles (Analyst sees operational/case scope; Supervisor, Admin, Auditor see full ledger; **nobody can edit or delete audit events**).
- **Main Information Displayed:** Event ID, Timestamp (ISO + IST), Actor (Name + Role + Simulated Indicator), Event Category (`DOCUMENT`, `EXTRACTION`, `MATCHING`, `SETTLEMENT`, `EXCEPTION`, `AI`, `APPROVAL`, `ADMIN`), Action Type, Target Entity (`Trade ID` / `Doc ID` / `Case ID`), Summary, Before/After State Diff indicator.
- **Layout Structure:** Immutable Ledger Notice Banner → Filter Toolbar → Chronological Table → Slide-over Event Payload & Diff Drawer.
- **Required Components:** ImmutableNoticeBanner, AuditFilterBar, AuditEventTable, JsonDiffDrawer, ExportAuditButton.
- **Buttons & Actions:** `Inspect Payload / Diff`, `Export Audit Trail (CSV/JSON)`, `Jump to Target Entity`.
- **Search & Filtering:** Search Event ID, Entity ID, Actor; filter by Category, Actor, Date Range.
- **Entry / Exit Points:** Entry: Sidebar `Audit Log`, Entity `View in Audit Log` links. Exit: Target Trade / Exception / Document detail views.
- **Required Mock Data:** 30+ chronological audit events capturing every simulated action across Vishal Khairnar, Yuvraj Vikhe, Akanksha Naik, Sameer Jadhav, Athrv Chavan, and `SYSTEM`.
- **States:**
  - *Loading:* Table skeleton.
  - *Empty:* `No audit events match current search criteria`.
  - *Error:* Ledger query failure alert.
  - *Success:* Live updates whenever any workflow action (upload, verify, match, approve, reject) occurs in the frontend session.
- **Responsive Behavior:** Drawer becomes modal on mobile; timestamp/actor columns stay readable.
- **Accessibility:** Monospace event IDs and JSON diffs readable with screen-reader labels; zero interactive delete/edit buttons.
- **Acceptance Criteria:** Performing any action (e.g., verifying an extracted field or approving a case) appends a new immutable audit event visible immediately in `/audit`.

---

## Screen 23: User Management (`/users`)
- **Classification:** Standalone Page (with Create/Edit User Dialog).
- **Objective:** Manage team accounts, role assignments, active/inactive statuses, and simulated demo directory settings.
- **Authorized Roles:** Admin (full CRUD), Supervisor (read-only team roster), Auditor (read-only). Hidden from Analyst.
- **Main Information Displayed:** User ID, Full Name (all 5 official team members seeded), Email, Role Badge, Department/Desk, Status (`ACTIVE`/`INACTIVE`), Assigned Open Cases Count, Last Simulated Login, Demo Account Badge.
- **Layout Structure:** Header (`Add Demo User` for Admin) → Search/Role filter bar → Users Table + User Editor Dialog.
- **Required Components:** UserDirectoryTable, RoleBadge, UserFormDialog (Zod-validated), StatusToggleConfirm.
- **Buttons & Actions:** `Create User` (Admin), `Edit Role / Status` (Admin), `View Assigned Cases` (links to filtered `/exceptions`).
- **Search & Filtering:** Search Name/Email; filter by Role, Active Status.
- **Entry / Exit Points:** Entry: Sidebar `User Management`. Exit: `/exceptions` filtered by user.
- **Required Mock Data:** Official 5-member roster (Vishal Khairnar, Yuvraj Vikhe, Akanksha Naik, Sameer Jadhav, Athrv Chavan) clearly marked `Simulated Demo Account`.
- **States:**
  - *Loading:* Table skeleton.
  - *Empty:* `No users match filter`.
  - *Error:* Prevent disabling the last active System Admin account.
  - *Success:* User role/status updated with audit log event.
- **Responsive Behavior:** Card/compact row adaptation on mobile.
- **Accessibility:** Confirmation dialog before deactivating a user; clear role descriptions inside editor.
- **Acceptance Criteria:** Admin cannot remove/disable their own active Admin privileges leaving 0 Admins; non-Admin roles cannot mutate user records.

---

## Screen 24: Settings (`/settings`)
- **Classification:** Standalone Page (Sectioned Tabs).
- **Objective:** Configure matching tolerances, deadline-aware risk priority weights, T+1 settlement cutoff parameters, AI safety settings, and workspace preferences.
- **Authorized Roles:** Admin (editable), Supervisor (read-only view). Hidden from Analyst and Auditor.
- **Main Information Displayed:** 4 structured configuration tabs:
  1. `Matching Rules` (Price tolerance INR/bps, Quantity tolerance = `0`, Date tolerance, Fuzzy candidate threshold).
  2. `Risk & SLA Rules` (T+1 Cutoff time e.g. `16:30 IST`, Exposure tier thresholds INR, Risk weight sliders summing to 100%).
  3. `AI & Evidence` (Confidence threshold for manual review e.g. `85%`, Mandatory evidence citation toggle, Manual fallback mode toggle).
  4. `Workspace` (Table default density `Balanced` / `Compact`, Demo environment notice).
- **Layout Structure:** Vertical or horizontal section tabs → Structured settings form cards with Save/Reset bar.
- **Required Components:** SettingsTabNav, NumericRuleInput, WeightAllocationValidator, RulePreviewCard, SaveBar.
- **Buttons & Actions:** `Save Configuration` (Admin), `Reset to Defaults` (Admin), `Discard Changes`.
- **Search & Filtering:** None (organized into 4 concise tabs).
- **Entry / Exit Points:** Entry: Sidebar `Settings`, Trade Matching `View Rules` link. Exit: Any sidebar link (unsaved-changes prompt if dirty).
- **Required Mock Data:** Default configuration object (`MatchingRuleConfig`, `RiskPriorityConfig`, `AISafetyConfig`).
- **States:**
  - *Loading:* Form card skeletons.
  - *Empty:* N/A (always initialized with defaults).
  - *Error:* Validation error if risk weights do not sum to `100%` or tolerance is negative.
  - *Success:* `Configuration saved` toast + `SETTINGS_UPDATED` audit log entry.
- **Responsive Behavior:** Side tabs switch to top scrollable tabs on `<900px`.
- **Accessibility:** Explicit unit labels (`INR`, `%`, `IST`, `days`), live total readout for risk weights.
- **Acceptance Criteria:** Risk weight total validates `= 100%`; updated matching/confidence thresholds reflect in simulated matching/extraction runs during session.

---

## Screen 25: User Profile (`/profile`)
- **Classification:** Standalone Page.
- **Objective:** Display active user's account details, role permissions summary, personal UI preferences (table density, notification toggles), and simulated demo role information.
- **Authorized Roles:** All 4 authenticated roles.
- **Main Information Displayed:** Profile Header (Name, Role, Simulated Demo Badge, Email, Desk), Personal Permissions Summary (read-only list of what active role can/cannot do), Display Preferences (`Table Density: Balanced/Compact`, `Currency Grouping: en-IN`), Quick Demo Persona Switcher (simulated mode notice).
- **Layout Structure:** Centered 2-column profile layout (max width `960px`): Left identity & permissions card / Right preferences & session card.
- **Required Components:** ProfileSummaryCard, PermissionChecklist, PreferenceForm, DemoPersonaSwitchPanel.
- **Buttons & Actions:** `Save Preferences`, `Switch Demo Persona` (simulated frontend mode only), `Sign Out`.
- **Search & Filtering:** None.
- **Entry / Exit Points:** Entry: Top Header User Menu → `Profile`. Exit: `/dashboard` or `/login` on sign out.
- **Required Mock Data:** Active `User` profile and role permission matrix slice.
- **States:**
  - *Loading:* Profile card skeleton.
  - *Empty:* N/A.
  - *Error:* Preference save error banner.
  - *Success:* `Preferences updated` toast; changing table density updates DataTables app-wide immediately.
- **Responsive Behavior:** 2-column stacks to 1-column `<768px`.
- **Accessibility:** Clear focus states, preference switches use `role="switch"` with `aria-checked`.
- **Acceptance Criteria:** Density preference persists in local preferences state and visibly adjusts table row padding across Trade Book and Exception Queue.

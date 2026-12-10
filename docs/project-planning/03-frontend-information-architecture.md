# 03 — Frontend Information Architecture

---

## 1. Navigation Architecture Overview

TradeSure AI follows an **Institutional Financial Operations Console** layout built around a persistent, collapsible left sidebar (`240px` expanded / `64px` icon rail) and a compact `52px` top application header.

### Sidebar Navigation Structure

| Group | Nav Item | Route | Presentation Pattern |
| :--- | :--- | :--- | :--- |
| **MAIN WORKSPACE** | Overview / Dashboard | `/dashboard` | Standalone Page |
| **TRADE OPERATIONS** | Trade Book | `/trades` | Standalone Page |
| | Document Center | `/documents` | Standalone Page |
| | Extraction Review | `/extraction-review` | Standalone Page (+ Split Document Pane) |
| | Trade Matching | `/matching` | Standalone Page |
| | Settlement Readiness | `/settlement` | Standalone Page |
| **EXCEPTION MANAGEMENT** | Exception Queue | `/exceptions` | Standalone Page |
| | My Assigned Cases | `/exceptions/assigned` | Nested Route / Filtered Workspace |
| | Approval Queue | `/approvals` | Standalone Page |
| **INTELLIGENCE & REPORTING** | AI Investigation | `/investigation` | Standalone Context Hub + Embedded Drawer in Trade/Exception Details |
| | Reports | `/reports` | Standalone Page |
| **ADMINISTRATION** | Counterparties & SSI | `/counterparties` | Standalone Page with Nested Tabs (`Counterparties` / `SSI Master`) |
| | User Management | `/users` | Standalone Page |
| | Audit Log | `/audit` | Standalone Page |
| | Settings | `/settings` | Standalone Page |

### Application Header Elements
1. **Global Search (`Ctrl+K` / `Cmd+K`):** Instant search across `Trade ID`, `ISIN`, `Security Symbol`, `Broker Ref`, `Document ID`, and `Exception Case ID`.
2. **Breadcrumb Navigation:** Hierarchical trail (e.g., `Trade Operations / Trade Book / TRD-2026-0104`).
3. **Workspace / Environment Badge:** Clearly shows `NSE/BSE Cash-Equity • T+1 Cycle • Simulated Demo Workspace`.
4. **Notifications Bell + Popover:** Live-style mock feed for new assignments, supervisor rejections, approaching T+1 cutoffs, and revised confirmations.
5. **User Profile Menu:** Active demo user badge (e.g., `Yuvraj Vikhe • Operations Analyst`), link to `/profile`, quick demo-role switcher (for Phases 2–7 evaluation), and Sign Out.

---

## 2. Role-Based Navigation Visibility Matrix

| Navigation Item | Operations Analyst | Operations Supervisor | System Admin | Auditor (Read-Only) |
| :--- | :---: | :---: | :---: | :---: |
| Overview / Dashboard | Visible (Analyst Focus) | Visible (Team & SLA Focus) | Visible (System Focus) | Visible (Compliance Focus) |
| Trade Book | Visible | Visible | Visible | Visible (Read-Only) |
| Document Center | Visible | Visible | Visible (Read-Only) | Visible (Read-Only) |
| Extraction Review | Visible | Visible | Hidden | Visible (Read-Only) |
| Trade Matching | Visible | Visible | Hidden | Visible (Read-Only) |
| Settlement Readiness | Visible | Visible | Hidden | Visible (Read-Only) |
| Exception Queue | Visible | Visible | Visible (Summary) | Visible (Read-Only) |
| My Assigned Cases | Visible | Visible | Hidden | Hidden |
| Approval Queue | Visible (Submitted by Me) | Visible (Actionable Checker Queue) | Hidden | Visible (Read-Only History) |
| AI Investigation | Visible | Visible | Hidden | Visible (Read-Only) |
| Reports | Visible | Visible | Visible | Visible |
| Counterparties & SSI | Visible (Read-Only Lookup) | Visible (Read-Only Lookup) | Visible (Full CRUD) | Visible (Read-Only) |
| User Management | Hidden | Visible (Team Roster Read-Only) | Visible (Full CRUD) | Visible (Read-Only) |
| Audit Log | Visible (Scoped) | Visible | Visible | Visible |
| Settings | Hidden | Visible (View Only) | Visible (Editable) | Hidden |

---

## 3. Standalone Pages vs. Nested Views, Dialogs & Contextual Panels

To prevent unnecessary page proliferation and keep operators in flow:

| Screen (# from Spec) | Classification | Route / Parent Context |
| :--- | :--- | :--- |
| 1. Login | Standalone Public Page | `/login` |
| 2. Dashboard | Standalone Page | `/dashboard` |
| 3. Trade Book | Standalone Page | `/trades` |
| 4. Trade Details | Nested Detail Page | `/trades/:tradeId` (with tabs: Overview, Comparison, SSI, Versions, Audit) |
| 5. Document Center | Standalone Page | `/documents` |
| 6. Document Upload | **Modal Dialog** (launched from Document Center / Dashboard) | Dialog inside `/documents` |
| 7. Document Preview | **Contextual Split Panel / Drawer** (also openable in `/extraction-review/:docId`) | Drawer in `/documents` & Split Pane in `/extraction-review` |
| 8. Extraction Review | Standalone Workbench (List + Split Review `/extraction-review/:docId`) | `/extraction-review` and `/extraction-review/:docId` |
| 9. Trade Matching | Standalone Batch Console | `/matching` |
| 10. Matching Results | **Nested Tab / Result View** inside Trade Matching | `/matching/runs/:runId` |
| 11. Trade Comparison | **Nested Split View / Contextual Drawer** | `/trades/:tradeId?tab=comparison` & `/matching/runs/:runId/compare/:candidateId` |
| 12. Settlement Readiness | Standalone Page + Embedded Trade Tab | `/settlement` and `/trades/:tradeId?tab=settlement` |
| 13. Exception Queue | Standalone Page | `/exceptions` |
| 14. My Assigned Cases | Nested Filtered View | `/exceptions/assigned` |
| 15. Exception Case Details | Nested Detail Page | `/exceptions/:caseId` |
| 16. AI Investigation | **Contextual Panel inside Exception/Trade Details** + Case-Linked Hub | `/investigation` (case-selector hub) & embedded tab inside `/exceptions/:caseId` |
| 17. Confirmation Version History | **Nested Tab & Timeline Drawer** | `/trades/:tradeId?tab=versions` & Drawer in `/documents` |
| 18. Supervisor Approval Queue | Standalone Page (with Detail Review Drawer) | `/approvals` |
| 19. Counterparty Management | Nested Tab inside Counterparties & SSI | `/counterparties` |
| 20. SSI Management | Nested Tab inside Counterparties & SSI | `/counterparties/ssi` (or `?tab=ssi`) |
| 21. Reports | Standalone Page | `/reports` |
| 22. Audit Log | Standalone Page (with Event Payload Drawer) | `/audit` |
| 23. User Management | Standalone Page (with Create/Edit User Dialog) | `/users` |
| 24. Settings | Standalone Page (Sectioned Tabs: Matching, Risk SLA, AI, Workspace) | `/settings` |
| 25. User Profile | Standalone Page (from Header Avatar Menu) | `/profile` |

---

## 4. Connected AI Investigation Principle

AI Investigation is **never** a standalone generic chat window.
- Entering from **Exception Case Details** (`EX-2026-001`) or **Trade Details** (`TRD-2026-0104`) binds the AI panel directly to that `caseId` / `tradeId`, preloading the **Trade Evidence Passport**, OMS values, SSI validation errors, and matching deltas.
- Visiting `/investigation` from the sidebar opens a **Case-Anchored Investigation Workbench** requiring selection of an active exception or trade case (defaulting to the highest-priority open case) with a strict side-by-side **Evidence Citation Rail** and **Recommended Corrective Action Card** requiring human submission and supervisor approval.

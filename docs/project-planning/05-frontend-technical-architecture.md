# 05 — Frontend Technical Architecture & Project Structure

---

## 1. Architectural Strategy

TradeSure AI uses a **modular, feature-sliced React + TypeScript architecture** decoupled from backend transport via **Repository Interfaces + Pluggable Adapters**.

### Core Rule: Frontend-First Without Rewrites
- **Phases 1–7:** All TanStack Query hooks and domain services talk to `MockDataAdapters` implementing async repository contracts with realistic simulated latency (`120–350ms`), deterministic calculations, and stateful in-memory session mutations (e.g., uploading a confirmation, approving an exception, appending audit events).
- **Phase 13:** Swap `MockDataAdapter` bindings to `RestApiAdapter` in the Repository Registry (`src/services/repositories/registry.ts`). Feature hooks, Zod schemas, domain types, and React components remain intact.

---

## 2. System & Frontend Layer Architecture Diagram

```mermaid
flowchart TD
    UI["User Interface (Pages & Role-Based Layouts)"] --> FC["Feature Components (TradeBook, ExtractionSplit, ComparisonMatrix, AI Panel)"]
    FC --> HS["Feature Hooks (TanStack Query) & Business Services"]
    HS --> VAL["Validation Schemas (Zod) & Financial Precision Helpers (Paise/Decimal)"]
    HS --> RI["Repository Interfaces (ITradeRepo, IDocumentRepo, IExceptionRepo, etc.)"]
    RI --> MA["Mock Data Adapter (Phases 1-7: Deterministic Seed + In-Memory Store)"]
    RI -. "Phase 13 Swap via Config" .-> RA["Future REST API Adapter (Fetch / HTTP Client + JWT)"]
    RA -.-> API["Future FastAPI Backend (/api/v1/* + Pydantic + RBAC)"]
    API -.-> DB["PostgreSQL + pgvector + Object Storage (MinIO)"]
```

---

## 3. Separation of 14 Architectural Concerns

| # | Layer / Concern | Location | Responsibility |
| :--- | :--- | :--- | :--- |
| **1** | **Application Configuration** | `src/constants/`, `src/app/config.ts` | Environment flags (`VITE_DATA_SOURCE=mock\|api`), T+1 cutoff defaults, role capability maps. |
| **2** | **Application Routing** | `src/app/router/` | React Router routes, `RoleGuard` route protection, breadcrumbs metadata, lazy-loaded feature pages. |
| **3** | **Authentication State** | `src/features/auth/` | Active `User`, `UserRole`, simulated persona switcher (Phases 2–7), future token refresh integration. |
| **4** | **Role-Based Layouts** | `src/app/layouts/` | `AppShell` (sidebar, header, global search, notification bell), `PublicLayout`, role-filtered navigation. |
| **5** | **Shared UI Components** | `src/components/ui/`, `tables/`, `feedback/` | shadcn/ui + Radix primitives, `FinancialDataTable` (TanStack Table), `StatusBadge`, `CurrencyDisplay`, `EmptyState`. |
| **6** | **Feature-Specific Components** | `src/features/<feature>/components/` | Domain widgets (e.g., `EvidencePassportCard`, `ThreeWaySsiMatrix`, `VersionDiffTable`, `AIInvestigationPanel`). |
| **7** | **Domain Types** | `src/types/` | Canonical TypeScript interfaces shared across features, services, and mock/API adapters. |
| **8** | **Feature Hooks** | `src/features/<feature>/hooks/` | TanStack Query `useQuery` / `useMutation` hooks managing cache invalidation and optimistic/loading states. |
| **9** | **Business Services** | `src/services/domain/` | Pure deterministic calculators: paise arithmetic, matching field diff engine, risk-priority scorer, T+1 SLA countdown. |
| **10** | **Repository Interfaces** | `src/services/repositories/` | Clean async contracts (`ITradeRepository`, `IDocumentRepository`, `IMatchingRepository`, `IExceptionRepository`, `IApprovalRepository`, `IAdminRepository`, `IAuditRepository`). |
| **11** | **Mock Data Adapters** | `src/services/mock/` | Stateful simulated backend implementing repository interfaces using consistent multi-scenario Indian equity seed data. |
| **12** | **Future REST API Adapters** | `src/services/adapters/` | Typed HTTP client implementations mapping FastAPI JSON DTOs to domain types (activated in Phase 13). |
| **13** | **Validation Schemas** | `src/features/<feature>/schemas/` | Zod schemas validating forms (upload, field correction, SSI CRUD, approval decision, settings weights) and external responses. |
| **14** | **Testing Utilities** | `tests/` | Vitest + React Testing Library custom renderers (Router + QueryClient + Role Auth wrapper) and financial calculation test helpers. |

---

## 4. Proposed Workspace Folder Structure

```text
TradeSure-AI/
├── AGENTS.md                         # Shared persistent project rules (tool-independent)
├── README.md                         # Project overview & setup instructions (Phase 1+)
├── docs/
│   ├── project-planning/             # Phase 0 architecture & specification docs (00..10)
│   └── phase-reports/                # Mandatory completion reports (phase-00..13)
├── public/                           # Static assets & favicon (Phase 1+)
├── src/                              # Frontend application (Phase 1+)
│   ├── app/
│   │   ├── router/                   # Route definitions & RBAC route guards
│   │   ├── providers/                # QueryClientProvider, AuthProvider, DensityProvider
│   │   └── layouts/                  # AppShell, Sidebar, TopHeader, PublicLayout
│   ├── components/
│   │   ├── ui/                       # Accessible shadcn/ui + Radix base primitives
│   │   ├── layout/                   # PageHeader, SplitPane, EntityHeaderBar
│   │   ├── tables/                   # Reusable TanStack FinancialDataTable & column helpers
│   │   └── feedback/                 # Skeletons, EmptyState, ErrorBanner, ConfirmDialog
│   ├── features/
│   │   ├── auth/                     # Login page, demo persona switcher, RBAC hooks
│   │   ├── dashboard/                # Role-aware KPIs, SLA countdown, urgent queue
│   │   ├── trade-book/               # Trade Book, Trade Details, Trade Comparison
│   │   ├── documents/                # Document Center, Upload Dialog, Preview Drawer
│   │   ├── extraction-review/        # Split workbench, Evidence Passport verification
│   │   ├── matching/                 # Batch matching console, results, version history
│   │   ├── settlement/               # Three-way SSI readiness workbench
│   │   ├── exceptions/               # Exception Queue, My Assigned Cases, Case Details
│   │   ├── investigation/            # Connected AI Investigation + Manual Fallback
│   │   ├── approvals/                # Supervisor Maker-Checker Approval Queue
│   │   ├── counterparties/           # Counterparty & Approved SSI Management
│   │   ├── reports/                  # Operational analytics & CSV/JSON export
│   │   ├── audit/                    # Immutable Audit Log & JSON diff drawer
│   │   ├── users/                    # User Directory & Role Management
│   │   └── settings/                 # Matching tolerances, Risk SLA weights, AI config
│   ├── services/
│   │   ├── repositories/             # TypeScript repository interfaces + factory registry
│   │   ├── adapters/                 # Future FastAPI REST adapters (stubbed interface)
│   │   ├── mock/                     # Seeded datasets + stateful in-memory mock store
│   │   └── domain/                   # Deterministic matching, paise math, risk scoring
│   ├── types/                        # Canonical domain interfaces (Section 14 entities)
│   ├── hooks/                        # Shared hooks (useDebounce, useRoleAccess, useDensity)
│   ├── lib/                          # Formatting (en-IN currency, IST dates), classnames
│   ├── constants/                    # Role permissions matrix, status metadata, nav tree
│   └── styles/                       # Tailwind CSS + WCAG-validated design tokens
└── tests/                            # Unit, component, integration & E2E test suites
```

### Standard Feature Module Convention
Each directory under `src/features/<feature>/` follows a predictable layout without premature nesting:
- `pages/` (top-level route views)
- `components/` (feature-only UI blocks)
- `hooks/` (TanStack Query hooks calling repository registry)
- `schemas/` (Zod validation schemas)
- `index.ts` (clean public exports for router)

---

## 5. Selected Frontend Technology Stack

| Concern | Technology | Rationale |
| :--- | :--- | :--- |
| **Core UI** | React + TypeScript (`strict: true`) + Vite | Fast HMR on student laptops; strong compile-time financial domain safety |
| **Styling & Primitives** | Tailwind CSS + shadcn/ui + Radix UI | Accessible keyboard/ARIA primitives (Dialogs, Drawers, Tabs, Popovers) with full token control |
| **Data Grids** | TanStack Table (`@tanstack/react-table`) | Headless sorting, filtering, column pinning, and dense financial row alignment |
| **Async & Caching** | TanStack Query (`@tanstack/react-query`) | Unified loading/error/success states ready for seamless REST API swap |
| **Forms & Validation** | React Hook Form + Zod | Declarative validation for Extraction edits, SSI forms, Approvals, and Settings |
| **Charts & Icons** | Recharts + Lucide React | Purposeful, lightweight SVG financial charts and crisp 1.5px institutional icons |
| **Testing** | Vitest + React Testing Library + Playwright | Fast unit/component coverage + end-to-end workflow verification |

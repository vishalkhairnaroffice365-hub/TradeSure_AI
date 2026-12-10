# 07 — UI Design Guidelines & Design System Strategy

---

## 1. Design Concept: Institutional Financial Operations Console

TradeSure AI is designed as a **light-theme-first institutional operations console** built for high-stakes daily reconciliation, auditability, and rapid exception resolution. It blends the tabular precision of **Bloomberg Terminal**, the calm financial clarity of **Stripe Dashboard**, the keyboard speed of **Linear**, and the semantic rigor of **SAP Fiori**—without copying any proprietary UI.

### Core Visual Principles
1. **Information & Evidence First:** Maximize scannable financial data and evidence lineage without clutter.
2. **Restrained Chrome:** 1px crisp `#E2E8F0` borders, minimal flat/1dp elevation, zero heavy drop shadows.
3. **Numeric Precision:** Every price, quantity, exposure, delta, and timestamp uses `font-variant-numeric: tabular-nums`.
4. **Zero AI Cliché:** No purple gradients, no glassmorphism, no neon glows, no robot/brain illustrations, no fake animated KPI counters.

---

## 2. WCAG 2.1 Validated Color Tokens

### Brand & Surface Palette
| Token Role | Hex | Usage | Contrast Verification |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F4F6F8` | Primary Soft Grey workspace backdrop | Base canvas |
| `--bg-surface` | `#FFFFFF` | Cards, data tables, drawers, modals | Base surface |
| `--bg-surface-subtle` | `#F8FAFC` | Table headers, zebra hover, secondary wells | Subtle contrast |
| `--brand-navy` | `#17243A` | Primary sidebar, primary text headings, high-trust CTAs | **15.56:1** on `#FFFFFF` (AAA) |
| `--brand-navy-hover` | `#223352` | Hover state for primary navy buttons/links | AAA on white |
| `--border-default` | `#E2E8F0` | Structural gridlines, card/table dividers | Subtle crisp framing |
| `--text-primary` | `#0F172A` | Primary body copy and financial values | >15:1 on white |
| `--text-secondary` | `#475569` | Column headers, metadata labels, helper text | >7:1 on white |

### Semantic Status Palette (WCAG AA Validated)
> **Design Decision:** Base `#D97706` (`3.19:1` on white) and `#DC5252` (`3.91:1` on white) fail WCAG AA `4.5:1` for normal body text. Therefore, base Amber and Red are reserved for **icons, borders, and chart strokes** (`>= 3:1` UI graphics), while status text on tinted pills uses darkened AA-compliant foreground tokens.

| Semantic State | Accent / Icon / Border | Soft Badge Fill | AA Text Foreground | Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **Matched / Verified / Ready** | `#0F766E` (Muted Teal, `5.47:1` on white) | `#CCFBF1` / `#F0FDFA` | `#115E59` | Clean STP match, verified field, SSI ready |
| **Warning / Needs Review / Pending** | `#D97706` (Amber) | `#FEF3C7` | `#92400E` | Low confidence, pending approval, SLA approaching |
| **Critical / Mismatch / Overdue** | `#DC5252` (Red) | `#FEE2E2` | `#991B1B` / `#B91C1C` | Price/Qty/SSI break, rejected action, overdue T+1 |
| **Informational / Version / Draft** | `#1D4ED8` / `#475569` | `#EFF6FF` / `#F1F5F9` | `#1E40AF` / `#334155` | `v2` confirmation, system audit tag, neutral |

*Accessibility Rule:* **Color is never the sole indicator.** Every status badge pairs color with an icon (`CheckCircle2`, `AlertTriangle`, `XCircle`, `Clock`) and explicit uppercase/title text label.

---

## 3. Typography & Financial Formatting

- **UI Sans Font:** `Inter`, system-ui, `-apple-system`, sans-serif.
- **Financial & Identifier Mono Font:** `JetBrains Mono`, `ui-monospace`, `SFMono-Regular`, monospace (for `Trade ID`, `ISIN`, `Doc Ref`, `FIX tags`, raw OCR snippets, and JSON audit diffs).
- **Scale:**
  - Page Title (`h1`): `20px` (`1.25rem`), weight `600`, tight tracking (`-0.015em`) — never oversized hero banners.
  - Section Header (`h2`): `15px` (`0.9375rem`), weight `600`.
  - Table Cell / Body: `13px` (`0.8125rem`), weight `400/500`, line-height `1.4`.
  - Table Header / Micro Label: `11px` (`0.6875rem`), weight `600`, uppercase, `+0.04em` tracking.
- **Financial Alignment & Number Rules:**
  - Currency: `INR` / `₹` formatted with Indian numbering (`en-IN`, e.g., `₹15,05,000.00` or `INR 15,05,000.00`).
  - Always right-align `Quantity`, `Price`, `Gross Value`, `Exposure`, `Variance`, and `Confidence %`.
  - Always apply `tabular-nums` (`class="tabular-nums"`).

---

## 4. Layout, Density & Component Standards

### Application Shell Wireframe (Low-Fidelity)
```text
+----------------------------------------------------------------------------------+
| [TradeSure AI]  Breadcrumb: Ops / Exceptions / EX-2026-001   [Search Ctrl+K] [N] [U]|
+----------------+-----------------------------------------------------------------+
| MAIN           | EX-2026-001  [CRITICAL • 94]  Price Mismatch • ₹5,000 Exposure   |
|  Overview      | Trade: TRD-2026-0104 (RELIANCE)   SLA: T+1 Cutoff in 02h 14m     |
| TRADE OPS      +-----------------------------------+-----------------------------+
|  Trade Book    | COMPARISON & EVIDENCE             | AI INVESTIGATION (CONNECTED)|
|  Document Ctr  | Field   | OMS      | Broker (v2)  | Root Cause Hypothesis       |
|  Extraction    | Price   | 1,500.00 | 1,505.00 [!] | -> Cites DOC-104 p.1 L14    |
|  Matching      | Qty     | 1,000    | 1,000    [✓] | -> Past Match: EX-2025-882  |
|  Settlement    |                                   |                             |
| EXCEPTIONS     | [Evidence Passport Drawer]        | Recommended Action:         |
|  Queue     [7] |                                   | [Adopt: Request Amendment]  |
|  My Cases  [3] | CORRECTIVE ACTION (MAKER)         |                             |
|  Approvals [2] | Action Type | Justification       | [Manual Fallback Available] |
| INTEL & ADMIN  | [Submit for Supervisor Approval]  |                             |
+----------------+-----------------------------------+-----------------------------+
```

### Extraction Review Split-Screen Wireframe (Low-Fidelity)
```text
+----------------------------------------------------------------------------------+
| DOC-2026-0104 (Kotak_Reliance_v1.pdf)  [Needs Review: 1 Field]  [Mark Ready]     |
+-----------------------------------------+----------------------------------------+
| SOURCE DOCUMENT PREVIEW                 | EXTRACTED FIELDS & EVIDENCE PASSPORT   |
| [Page 1/2]  [Zoom 100%]  [Highlight On] | Field: Execution Price                 |
| +-------------------------------------+ | Value: [ 1,505.00 ]   Confidence: 68%  |
| | CONFIRMATION NO: KTK-99210          | | Source: Page 1, Line 14  [Jump ->]     |
| | SECURITY: RELIANCE INDUSTRIES       | | Raw Text: "RATE/SH: INR 1,505.00*"     |
| | QTY: 1,000   [RATE: INR 1,505.00]   | | Status: [Needs Review]  [Verify] [Edit]|
| +-------------------------------------+ +----------------------------------------+
```

### Table Density Modes
- **Balanced (Default):** `42px` row height, `10px 12px` cell padding — ideal for 8-hour daily reconciliation.
- **Compact (User Preference):** `34px` row height, `6px 10px` cell padding — power-user high-density mode.

---

## 5. Strictly Forbidden UI Anti-Patterns

- Generic SaaS hero banners or purple/blue gradient backgrounds.
- Glassmorphic blur cards or neon glowing borders.
- Cartoon AI robots, sparkles, or brain icons.
- Oversized `48px` KPI cards filled with empty whitespace.
- Decorative sparklines or gauge dials without operational utility.
- Fake/unclickable placeholder buttons (every visible control must function or be hidden/disabled with clear RBAC reason).
- Unbounded auto-refresh animations or bouncy transitions (keep transitions subtle `<= 150ms` or instant for keyboard actions).

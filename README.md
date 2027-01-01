# LedgerMatrix

> **Advanced Local-First Personal Budget, Envelope Allocation, Debt Payoff Simulator & Cash-Flow Command Center** â€” 100% private in-browser, zero cloud lock-in, zero bank credentials, zero runtime dependencies.

[![CI](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/ci.yml/badge.svg)](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/pages.yml/badge.svg)](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6.svg)](./tsconfig.json)
[![Runtime Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-22d3ee.svg)](./package.json)

---

## Why LedgerMatrix?

Most personal finance apps demand your banking passwords, upload your spending habits to third-party servers, or lock basic forecasting behind monthly subscriptions. **LedgerMatrix** flips the model:

- **100% Local-First & Private**: Every calculation, chart, and ledger record lives exclusively in your browser (`localStorage`). Works completely offline and deploys statically to GitHub Pages in seconds.
- **Exact Integer-Cent Accounting**: All currency arithmetic, envelope rollovers, interest accruals, and CSV imports operate on integer cents and milli-percent basis points â€” zero IEEE-754 floating-point drift.
- **Zero Runtime Dependencies**: Strict TypeScript bundled with `esbuild` into a single static `assets/app.js` with custom handcrafted SVG visualizations.

---

## Flagship Features

| Module | Capabilities |
| --- | --- |
| **Zero-Based & Envelope Budgeting** | Allocate every dollar of monthly income into customizable category envelopes (Housing, Groceries, Transport, Investments, Emergency Fund, Fun, etc.) with live **Ready to Assign**, optional **cumulative rollover**, per-month overrides, and **emerald / amber / crimson** overspend alerts. |
| **Transaction Ledger & Recurring Templates** | Fast add/edit/delete via inline modal (`N` shortcut), instant multi-facet search/filter (category, type, month/all-months, tag, `/` shortcut), and **duplicate-protected one-click monthly posting** for recurring salaries, rent, and subscriptions. |
| **Custom Zero-Dependency SVG Visuals** | **6-Month Cash-Flow Bar + Net Savings Line Chart**, **Spending Breakdown Donut Chart** (with hover tooltips & click-to-filter), **12-Month Net-Worth & Investment Forecast Area Chart**, and **Debt Snowball vs Avalanche Payoff Curves**. |
| **Debt Payoff Simulator** | Compare **Debt Snowball** (smallest balance first) vs **Debt Avalanche** (highest APR first) with an interactive extra-payment slider, cascading freed minimum payments, exact payoff dates, total interest, and dollars saved. |
| **12-Month Net-Worth & Emergency Runway** | Interactive sliders for savings rate, expected annual investment return, and invest/cash split; tracks months of essential living expenses covered and savings goal ETAs. |
| **Bank CSV + Encrypted Backups** | Hardened **RFC-4180 CSV parser** (quoted commas, escaped quotes, embedded CRLF/LF newlines, UTF-8 BOM, European `;` auto-detection, split Debit/Credit columns), CSV export with formula-injection protection, plus **Web Crypto AES-256-GCM + PBKDF2** encrypted & plain JSON workspace backups. |
| **UX Polish** | Multi-currency selector (`$`, `â‚¬`, `Â£`, `A$`, `Â¥`), Dark/Light theme toggle, 1-click **Load Realistic Demo** onboarding, and **Undo Delete Toast** recovery. |

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `N` | Open Quick-Add Transaction modal from any tab |
| `/` | Jump to Transaction Ledger search bar |
| `Esc` | Close active modal |

---

## Quick Start

### Prerequisites
- Node.js 20+ (only required for local development, building, and testing; end users only need a modern browser).

### Local Development
```bash
git clone https://github.com/thesamuraisteve/ledgermatrix.git
cd ledgermatrix
npm install
npm run dev
```
Open `http://127.0.0.1:4173` in your browser. Changes in `src/` rebuild automatically.

### Build, Typecheck & Test
```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm run test        # Run Vitest unit test suite
npm run build       # Bundle minified static assets/app.js
```

---

## Architecture

```
ledgermatrix/
â”œâ”€â”€ index.html                  # Zero-dependency static entry shell
â”œâ”€â”€ assets/
â”‚   â”œâ”€â”€ styles.css              # Dark/Light theme tokens & responsive command-center UI
â”‚   â””â”€â”€ app.js                  # esbuild static bundle (GitHub Pages ready)
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ types.ts                # Strict domain models (integer cents, envelopes, debt, forecast)
â”‚   â”œâ”€â”€ main.ts                 # Browser entry point
â”‚   â”œâ”€â”€ core/
â”‚   â”‚   â”œâ”€â”€ money.ts            # Integer-cent arithmetic, multi-currency formatter, exact rate math
â”‚   â”‚   â”œâ”€â”€ budget.ts           # Zero-based allocation, multi-month rollover, cash-flow series
â”‚   â”‚   â”œâ”€â”€ debt.ts             # Snowball vs Avalanche cascading amortization simulator
â”‚   â”‚   â”œâ”€â”€ forecast.ts         # 12-month net-worth compounding, runway & goal progress
â”‚   â”‚   â”œâ”€â”€ csv.ts              # Hardened RFC-4180 parser/serializer & smart bank column mapper
â”‚   â”‚   â”œâ”€â”€ recurring.ts        # Idempotent monthly recurring template poster
â”‚   â”‚   â”œâ”€â”€ crypto.ts           # Web Crypto AES-256-GCM + PBKDF2 encrypted workspace backups
â”‚   â”‚   â”œâ”€â”€ sampleData.ts       # Realistic 6-month interactive demo generator
â”‚   â”‚   â””â”€â”€ storage.ts          # Resilient localStorage persistence
â”‚   â”œâ”€â”€ charts/
â”‚   â”‚   â””â”€â”€ svgCharts.ts        # Handcrafted accessible SVG chart renderers
â”‚   â””â”€â”€ ui/
â”‚       â””â”€â”€ app.ts              # Multi-tab reactive UI, modal, undo toast & tooltips
â”œâ”€â”€ tests/                      # Comprehensive Vitest unit test suite
â”œâ”€â”€ scripts/
â”‚   â”œâ”€â”€ build.mjs               # Production esbuild bundler
â”‚   â””â”€â”€ dev.mjs                 # Local watch + static HTTP dev server
â””â”€â”€ .github/workflows/          # CI & automated GitHub Pages deployment
```

---

## Deploying to GitHub Pages

1. Push this repository to GitHub (`https://github.com/thesamuraisteve/ledgermatrix`).
2. In **Settings â†’ Pages**, set **Source** to **GitHub Actions**.
3. Every push to `main` automatically builds `assets/app.js` and publishes the static app via [`.github/workflows/pages.yml`](./.github/workflows/pages.yml).

---

## Privacy & Security

- Zero telemetry, zero analytics scripts, zero external CDN requests.
- Optional workspace export encryption uses native browser Web Crypto (`PBKDF2-SHA256` with 120,000 iterations + `AES-256-GCM` with random 16-byte salt and 12-byte IV).
- See [SECURITY.md](./SECURITY.md) for responsible disclosure guidelines.

---

## Contributing & License

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

Licensed under the [MIT License](./LICENSE).

# LedgerMatrix

A private, browser-based personal finance app for zero-based envelope budgeting, cash-flow tracking, debt payoff modeling, and 12-month net-worth forecasting.

**Try it live:** https://thesamuraisteve.github.io/ledgermatrix/

![LedgerMatrix personal finance dashboard preview](docs/preview.png)

[![CI](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/ci.yml/badge.svg)](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/pages.yml/badge.svg)](https://github.com/thesamuraisteve/ledgermatrix/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6.svg)](./tsconfig.json)
[![Runtime Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-22d3ee.svg)](./package.json)

---

## Why I built this

Most budgeting apps ask for your bank login, sync your purchase history to a remote server, and put basic projections behind a monthly subscription. LedgerMatrix takes the opposite approach:

- **Your numbers never leave your browser.** Everything is stored locally in `localStorage`. There is no backend, no account creation, no analytics, and no external API calls.
- **Exact cent-by-cent math.** Balances, rollovers, interest accrual, and CSV imports all use integer cents and scaled basis-point math so rounding errors never creep into your totals.
- **Fast and self-contained.** Built in strict TypeScript with zero runtime dependencies and handcrafted SVG charts, bundled into a single static `assets/app.js` file that runs offline or straight from GitHub Pages.

---

## What you can do with it

- **Zero-Based Envelope Budgeting:** Assign every dollar of monthly income across your categories until **Ready to Assign** hits `$0.00`. Toggle rollover per envelope, override individual months, and spot categories approaching or over their limit.
- **Transaction Ledger & Recurring Bills:** Quickly log or edit income and expenses (press `N` from anywhere), filter by merchant, category, tag, or month (press `/`), and post recurring paychecks or bills in one click without creating duplicates.
- **Interactive SVG Charts:** Inspect 6-month income vs. expenses and net savings, click slices in the spending breakdown donut to filter your ledger, track a 12-month net-worth projection, and compare debt payoff curves visually.
- **Debt Snowball vs. Avalanche Simulator:** Add credit cards and loans, drag the extra monthly payment slider, and see the exact payoff timeline, payoff order, total interest, and dollars saved between Snowball (smallest balance first) and Avalanche (highest APR first).
- **12-Month Net-Worth Forecast & Emergency Runway:** Adjust your savings rate, expected return, and investment/cash split to see how your net worth compounds, how many months of essential expenses your cash covers, and when you will reach each savings goal.
- **Bank CSV Import & Encrypted Backups:** Import bank exports with an RFC-4180 parser (handles quoted commas, UTF-8 BOMs, European `;` delimiters, and split Debit/Credit columns), export CSVs safely, or back up your full workspace as plain JSON or an AES-256-GCM encrypted file using the browser's built-in Web Crypto API.
- **Comfort & Customization:** Switch between `$`, `€`, `£`, `A$`, and `¥`, toggle Dark or Light mode, test everything immediately with the **Load 6-Month Sample Budget** button, and recover accidental deletes via the undo toast.

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `N` | Open the Quick-Add Transaction modal from any tab |
| `/` | Jump straight to the Transaction Ledger search bar |
| `Esc` | Close the active modal |

---

## Running Locally

You only need Node.js 20+ if you want to develop, run tests, or rebuild the bundle. To just use the app, open the live GitHub Pages site or `index.html` over any static server.

```bash
git clone https://github.com/thesamuraisteve/ledgermatrix.git
cd ledgermatrix
npm install
npm run dev
```

Then open `http://127.0.0.1:4173` in your browser. Edits inside `src/` rebuild automatically.

### Scripts

```bash
npm run typecheck   # Strict TypeScript type checking (tsc --noEmit)
npm run test        # Run the Vitest unit test suite
npm run build       # Build the minified assets/app.js bundle
```

---

## Project Layout

```text
ledgermatrix/
├── index.html                  # Static HTML entry point
├── assets/
│   ├── styles.css              # Dark/Light themes, custom scrollbars, responsive layout
│   └── app.js                  # esbuild production bundle
├── docs/
│   └── preview.png             # Dashboard preview screenshot
├── src/
│   ├── types.ts                # Core TypeScript models
│   ├── main.ts                 # App bootstrap
│   ├── core/
│   │   ├── money.ts            # Integer-cent math, currency & compact axis formatting
│   │   ├── budget.ts           # Envelope allocation, rollover engine & cash-flow series
│   │   ├── debt.ts             # Snowball vs. Avalanche amortization simulator
│   │   ├── forecast.ts         # 12-month net-worth compounding, runway & goals
│   │   ├── csv.ts              # RFC-4180 CSV parser/exporter & bank column detector
│   │   ├── recurring.ts        # Duplicate-safe monthly recurring transaction poster
│   │   ├── crypto.ts           # Web Crypto AES-256-GCM + PBKDF2 backup encryption
│   │   ├── sampleData.ts       # Clean blank workspace & 6-month sample budget
│   │   └── storage.ts          # Resilient localStorage persistence
│   ├── charts/
│   │   └── svgCharts.ts        # Zero-dependency SVG chart renderers
│   └── ui/
│       └── app.ts              # Reactive multi-tab UI, modals, tooltips & toasts
├── tests/                      # Vitest unit test suite
├── scripts/
│   ├── build.mjs               # Production esbuild script
│   └── dev.mjs                 # Watch mode + local static dev server
└── .github/workflows/          # CI checks & automatic GitHub Pages deployment
```

---

## Privacy & Security

- Zero telemetry, zero third-party scripts, and zero CDN requests.
- Optional encrypted backups use native browser Web Crypto (`PBKDF2-SHA256` with 120,000 iterations + `AES-256-GCM` with a random 16-byte salt and 12-byte IV).
- See [SECURITY.md](./SECURITY.md) for responsible disclosure details.

---

## Contributing & License

Pull requests and bug reports are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) to get started.

Licensed under the [MIT License](./LICENSE).

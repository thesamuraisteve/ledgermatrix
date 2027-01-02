# LedgerMatrix v2.0

Local-first personal budget command center: multi-account ledger, Recurring Bills & Subscription Radar, 30-year FIRE / Coast-FIRE net-worth simulator, and Snowball vs. Avalanche debt optimizer.

**[Launch Live App](https://thesamuraisteve.github.io/ledgermatrix/)** · [Report a Bug](https://github.com/thesamuraisteve/ledgermatrix/issues) · [MIT License](LICENSE) · Zero Runtime Dependencies

![LedgerMatrix UI Preview](docs/preview.png)

## Quick Start

Open directly in your browser (100% local storage, zero cloud account), or run locally:

- **Browser (no install):** Open **[https://thesamuraisteve.github.io/ledgermatrix/](https://thesamuraisteve.github.io/ledgermatrix/)**
- **Run locally:**

```bash
git clone https://github.com/thesamuraisteve/ledgermatrix.git
cd ledgermatrix
npm install
npm run dev
```

<details>
<summary><strong>Installation Help &amp; Troubleshooting (Windows, PowerShell, <code>npm.cmd</code>)</strong></summary>

### Prerequisites
- **Node.js 18+** (includes `npm`) — download LTS from [nodejs.org](https://nodejs.org/)
- **Git** — download from [git-scm.com](https://git-scm.com/)

### If `npm` fails on Windows PowerShell
Windows PowerShell often blocks `npm.ps1` with:
> `npm.ps1 cannot be loaded because running scripts is disabled on this system.`

You have **three easy ways** to fix this:
1. **Use `npm.cmd` instead of `npm`** (fastest, no system changes):
   ```powershell
   npm.cmd install
   npm.cmd run build
   npm.cmd run dev
   ```
2. **Or run the commands in Command Prompt (`cmd`)** or Git Bash instead of PowerShell.
3. **Or allow local scripts for your user account** once in PowerShell, then use normal `npm`:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   ```

### Other common issues
- **`node` or `npm` is not recognized:** Install Node.js LTS from [nodejs.org](https://nodejs.org/) and close/reopen your terminal so `PATH` refreshes.
- **`npm.cmd` still not found:** Add `C:\Program Files\nodejs\` to your Windows System `PATH` or run the Node.js installer's Repair option.
- **No Node.js installed?** You do not need Node.js to use LedgerMatrix — just open the live link at [https://thesamuraisteve.github.io/ledgermatrix/](https://thesamuraisteve.github.io/ledgermatrix/) in any modern browser.

</details>

<details>
<summary><strong>What's New in v2.0 &amp; Key Features</strong></summary>

- **Clean `$0.00` Start + 1-Click Sample Budget:** Starts completely blank with zero tracking, or load a 6-month v2.0 sample dataset with one click.
- **Recurring Bills &amp; Subscription Radar (`src/engines/recurring.ts`):** Track monthly, biweekly, and annual bills/subscriptions with an upcoming due-date calendar strip, annual burn projection (`$X/yr`), **1-click "Post Due Bills to Ledger"**, and an unused-subscription savings estimator (including 10-year compounded opportunity cost).
- **FIRE / Coast-FIRE &amp; 1–30 Year Net-Worth Simulator (`src/engines/forecast.ts`):** Interactive compound SVG trajectory chart with sliders for horizon (1–30 yrs), monthly savings rate, expected return, inflation, and Safe Withdrawal Rate (`3.5%` / `4.0%`), showing exact projected FI Date and pinned `$100k`, `$250k`, `$500k`, and `FI Target` milestones.
- **Multi-Account Support &amp; Smart Keyword Rules (`src/engines/accounts.ts`):** Track `Checking`, `Savings`, `Credit Card`, and `Investment` balances on Overview and Transactions, plus customizable keyword auto-categorization rules (`uber`, `woolworths/trader joes`, `netflix`, etc.) for both manual entry and bank CSV imports.
- **Command Palette (`Ctrl+K`) &amp; Debt Optimizer:** Instant keyboard-driven quick actions (`Add Transaction`, `Log Recurring Bill`, `Switch Currency`, `Export Encrypted Backup`, `Load Sample`), interactive Snowball vs. Avalanche debt comparison, and AES-256-GCM encrypted local JSON backups.

</details>

<details>
<summary><strong>Development &amp; Test Scripts</strong></summary>

```bash
npm run dev        # Start local dev server
npm run typecheck  # Strict TypeScript type-checking
npm run build      # Build zero-dependency production bundle
npm test           # Run budget, recurring radar, FIRE, rules & debt unit tests
```

</details>

---

Built by **[Steve (@thesamuraisteve)](https://github.com/thesamuraisteve)** · Copyright (c) 2026 Steve (@thesamuraisteve) · Released under the [MIT License](LICENSE).

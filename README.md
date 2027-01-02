# LedgerMatrix

Local-first personal budget planner, net-worth tracker, and Snowball vs. Avalanche debt simulator.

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
<summary><strong>Key Features</strong></summary>

- Starts completely clean at `$0.00` (with a one-click sample dataset toggle if you want to explore first).
- Track income, recurring bills, categorized expenses, savings goals, and monthly cashflow surplus.
- Interactive Snowball vs. Avalanche debt payoff simulator with unified SVG comparison charts showing exact interest saved and payoff dates.
- Export and import JSON/CSV backups locally — your financial data never leaves your browser.

</details>

<details>
<summary><strong>Development & Test Scripts</strong></summary>

```bash
npm run dev        # Start local dev server
npm run build      # Build production bundle
npm test           # Run budget and debt amortization tests
```

</details>

---

Built by **[Steve (@thesamuraisteve)](https://github.com/thesamuraisteve)** · Copyright (c) 2026 Steve (@thesamuraisteve) · Released under the [MIT License](LICENSE).

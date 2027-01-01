# Changelog

All notable changes to **LedgerMatrix** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-04-20

### Added
- **Zero-Based & Envelope Budgeting Engine**: Monthly income allocation, live `Ready to Assign`, per-month budget overrides, cumulative multi-month rollover, and emerald/amber/crimson overspend alerts.
- **Transaction Ledger & Recurring Templates**: Fast quick-add/edit modal (`N` shortcut), search/filter by category/type/month/tag (`/` shortcut), and idempotent one-click monthly recurring bill posting.
- **Custom Zero-Dependency SVG Charts**: 6-month Cash-Flow Bar + Net Savings chart, interactive click-to-filter Spending Breakdown Donut, 12-Month Net-Worth & Investment Forecast chart, and Debt Snowball vs Avalanche comparison chart with hover tooltips.
- **Debt Payoff Simulator**: Exact integer-cent amortization engine comparing Debt Snowball vs Debt Avalanche with extra monthly payment slider, cascading freed minimum payments, payoff dates, and total interest savings.
- **12-Month Forecast, Emergency Runway & Savings Goals**: Interactive savings-rate, return-rate, and investment-allocation sliders, plus essential-expense runway tracker and goal ETA projections.
- **Bank CSV Import/Export & Encrypted Backups**: Hardened RFC-4180 CSV parser (quoted commas, escaped quotes, embedded newlines, BOM, semicolon auto-detection, debit/credit split), formula-safe CSV export, and Web Crypto `AES-256-GCM` + `PBKDF2` encrypted JSON workspace backup/restore.
- **Theme, Currency & Recovery UX**: Dark/Light theme toggle, multi-currency selector (`$`, `€`, `£`, `A$`, `¥`), empty-state onboarding with 1-click "Load Realistic Demo", and Undo Delete Toast.
- **Automated CI & GitHub Pages Workflows**: Full TypeScript strict typecheck, Vitest unit test suite, and static GitHub Pages deployment pipeline.

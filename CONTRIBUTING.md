# Contributing to LedgerMatrix

Thank you for considering contributing to **LedgerMatrix**! We welcome bug reports, feature proposals, documentation improvements, and pull requests.

## Core Principles

1. **Zero Runtime Dependencies**: Keep the shipped browser bundle dependency-free and static-hostable.
2. **Integer-Cent Financial Accuracy**: Never perform currency arithmetic directly on floating-point dollars. Use helpers from `src/core/money.ts`.
3. **100% Local-First Privacy**: Never introduce external network calls, telemetry, or third-party scripts.
4. **Strict TypeScript & Unit Tests**: Every new calculation or parser feature must pass `npm run typecheck` and include Vitest unit tests under `tests/`.

## Development Workflow

```bash
# 1. Fork & clone the repo
git clone https://github.com/thesamuraisteve/ledgermatrix.git
cd ledgermatrix

# 2. Install dev dependencies
npm install

# 3. Start local dev server with live rebuild
npm run dev

# 4. Run full verification before opening a PR
npm run typecheck
npm run test
npm run build
```

## Pull Request Checklist

- [ ] Code compiles cleanly with `npm run typecheck`
- [ ] All tests pass with `npm run test` (and new tests cover your change)
- [ ] Production static bundle builds cleanly with `npm run build`
- [ ] No runtime dependencies or external network calls added
- [ ] Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`)

# Security Policy

## Local-First Privacy Model

LedgerMatrix is designed as a 100% client-side, offline-capable static web application:

- Financial records are stored strictly in your browser's `localStorage`.
- No data is ever transmitted to external servers.
- Optional encrypted backups use the browser's native Web Crypto API (`PBKDF2` with `SHA-256`, 120,000 iterations, random 16-byte salt, and `AES-256-GCM` with random 12-byte IV).
- CSV exports neutralize leading spreadsheet formula characters (`=`, `@`, `\t`, `\r`) in free-text cells.

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.0.x   | Yes       |

## Reporting a Vulnerability

If you discover a security vulnerability (such as an XSS vector, cryptographic flaw in backup encryption, or CSV sanitization bypass), please **do not** open a public issue.

Instead, report it privately via GitHub Security Advisories on the repository (`https://github.com/thesamuraisteve/ledgermatrix/security/advisories/new`).

Please include:
- A clear description of the vulnerability and potential impact
- Steps to reproduce or a minimal proof-of-concept
- Suggested remediation (if known)

We aim to acknowledge reports within 48 hours and release a patch promptly.

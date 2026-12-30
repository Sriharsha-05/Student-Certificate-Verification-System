# Shift-Left DevSecOps & Quality Guide

This repository enforces quality, formatting, smart-contract security, secret scanning, and automated testing as early as possible—before code leaves a developer's machine and again on every pull request.

## Local Gates (Pre-Commit)

Husky installs `.husky/pre-commit`, which automatically runs on every `git commit`:

1. **`lint-staged`**
   - `client/src/**/*.{ts,tsx}` → Prettier + ESLint (`--max-warnings=0`)
   - `server/src/**/*.ts` → Prettier + ESLint (`--max-warnings=0`)
   - `blockchain/contracts/**/*.sol` → Solhint (`blockchain/.solhint.json`)
   - Config/docs files (`json`, `md`, `yml`, `yaml`, `js`, `mjs`) → Prettier
2. **`node scripts/secret-scan.mjs --staged`**
   - Blocks accidentally staged `.env` files, PEM private keys, hardcoded Ethereum private keys, Pinata JWTs, AWS/GitHub tokens, and MongoDB URIs with embedded credentials.

## Available Root Commands

| Command                                   | Purpose                                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run verify:local`                    | Runs formatting check, secret scan, lint (with Solhint + `--max-warnings=0`), build, and tests |
| `npm run format:check`                    | Verifies Prettier formatting across TS/TSX/JS/JSON/MD/YAML                                     |
| `npm run lint`                            | Runs Solhint + `tsc` (`blockchain`), ESLint + `tsc` (`server` & `client`)                      |
| `npm run security:secrets`                | Scans all repository files for hardcoded secrets or `.env` files                               |
| `npm run security:audit`                  | Runs `npm audit --omit=dev --audit-level=high` against production dependencies                 |
| `npm run test:coverage`                   | Runs Jest (`server`) and Vitest (`client`) coverage checks with enforced thresholds            |
| `npm run coverage --workspace=blockchain` | Runs `solidity-coverage` for smart contract coverage                                           |
| `npm run test:e2e`                        | Runs Playwright end-to-end verification tests                                                  |

## CI Pipeline (`.github/workflows/ci.yml`)

Every push and pull request runs five checks with least-privilege permissions (`contents: read`) and stale-run cancellation:

1. **Quality & Security** — Prettier check, custom secret scan, Gitleaks secret scan, and production dependency audit.
2. **Smart Contracts** — Solhint, TypeScript check, Hardhat compile, Mocha/Chai tests, and `solidity-coverage`.
3. **Backend API** — ESLint (`--max-warnings=0`), TypeScript build, and Jest/Supertest integration tests with coverage thresholds.
4. **Frontend SPA** — ESLint (`--max-warnings=0`), Vite production build, and Vitest tests with coverage thresholds.
5. **Full-Stack E2E** — Spins up a local Hardhat node, deploys `CertificateVerification.sol`, starts the Express API and Vite frontend, and runs Playwright end-to-end verification (uploading reports on failure).

## Tracked Advisory Notes

- **Dependency audit (`npm audit --omit=dev --audit-level=high`):** Marked advisory (`continue-on-error: true`) in CI because the two currently flagged chains require breaking upstream majors rather than safe patch bumps:
  - `mongodb` driver advisories (`GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, `GHSA-c5cf-gf4q-92vj`) transitive via `mongoose@8.x` (fix requires `mongoose@9.x`).
  - `zod <4.6.6` (`GHSA-mrhx-c7xc-m3w5`) transitive via `web3@4.16.0` (`web3-validator` and `abitype`; fix requires upstream `web3` migration to Zod 4).
- **Smart contract coverage (`solidity-coverage@0.8.17`):** Runs on Ubuntu in GitHub Actions CI. On Windows systems with Application Control blocking unsigned `.node` bindings, `solidity-coverage` resolves `hardhat@2.30.0` (`@nomicfoundation/edr`), whereas `npm test --workspace=blockchain` stays pinned to pure-JS `hardhat@2.19.5` and runs cleanly locally.

## Dependency Automation

`.github/dependabot.yml` opens weekly pull requests for npm and GitHub Actions security/version updates.

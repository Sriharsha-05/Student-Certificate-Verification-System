## Summary

<!-- Describe what this PR changes and why. -->

## Shift-Left Quality & Security Checklist

- [ ] `npm run lint` passes with zero errors and zero warnings across `blockchain`, `server`, and `client`
- [ ] `npm run format:check` passes cleanly
- [ ] `npm run security:secrets` passes (no private keys, `.env` files, Pinata JWTs, or DB credentials staged)
- [ ] Smart contracts: `solhint` clean and no sensitive student PII added on-chain
- [ ] Tests & coverage pass (`npm run test:coverage` / `npm test`)
- [ ] E2E verification flow checked for user-facing or blockchain changes (`npm run test:e2e`)
- [ ] Environment/API/contract changes documented in `docs/` and `.env.example`

## Test Evidence

<!-- Paste concise command results or screenshots if UI changed. -->

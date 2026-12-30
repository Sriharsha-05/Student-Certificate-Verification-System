# System Architecture — CertiChain

## 1. High-Level Overview

CertiChain is a decentralized academic credential issuance and verification SaaS platform designed around a strict separation between **cryptographic trust** (Ethereum smart contract + SHA-256) and **institutional application indexing** (Node.js + MongoDB + Pinata IPFS).

```
┌──────────────────┐        MetaMask / Web3.js         ┌──────────────────────────────┐
│  React + Vite    │ ────────────────────────────────▶ │  Ethereum Smart Contract     │
│  Frontend SPA    │                                   │  CertificateVerification.sol │
└────────┬─────────┘                                   └──────────────▲───────────────┘
         │ HTTPS + JWT                                                │ Web3.js RPC
         ▼                                                            │
┌──────────────────┐        Pinata Pinning API         ┌──────────────┴───────────────┐
│  Express.js + TS │ ────────────────────────────────▶ │  IPFS (Pinata Decentralized) │
│  REST API        │                                   └──────────────────────────────┘
└────────┬─────────┘
         │ Mongoose
         ▼
┌──────────────────┐
│  MongoDB Atlas   │
│  Application DB  │
└──────────────────┘
```

## 2. Trust Boundaries & Data Privacy

- **Blockchain Source of Truth:** `CertificateVerification.sol` stores only `bytes32 certificateHash`, `string certificateId`, `string ipfsCID`, `address issuer`, `uint256 issuedAt`, `bool isRevoked`, `uint256 revokedAt`, and `string revocationReason`.
- **Zero On-Chain PII:** Student full names, emails, university identifiers, and departments never appear on public Ethereum state.
- **2-Phase Non-Custodial Issuance:**
  1. `POST /api/certificates/prepare` generates the QR-embedded PDF, calculates its SHA-256 digest, pins the PDF to Pinata IPFS, and creates an expiring `CertificateDraft`.
  2. The admin signs `issueCertificate(...)` directly in MetaMask via Web3.js.
  3. `POST /api/certificates/finalize` independently verifies the mined Ethereum transaction receipt and on-chain state before persisting the `Certificate` record in MongoDB.
- **Failure Safety:** If MetaMask signing is cancelled or an on-chain transaction reverts, the backend discards the draft and unpins the temporary PDF from IPFS without creating any misleading issuance record.

## 3. Verification Engine

Public verification accepts a **Certificate ID**, **QR code** (`/verify/:certificateId`), or **PDF file upload**:

1. Uploaded PDFs undergo MIME, extension, and `%PDF-` magic-byte checks before computing SHA-256.
2. The backend queries `CertificateVerification.sol` via Web3.js to check existence, hash equality, and `isRevoked`.
3. Outcomes strictly map to `VERIFIED`, `REVOKED`, `TAMPERED`, or `INVALID`.

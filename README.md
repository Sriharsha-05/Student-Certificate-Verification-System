# CertiChain — Student Certificate Verification System

> **Trust Every Credential. Verify Every Achievement.**  
> A production-style decentralized academic credential issuance and verification platform powered by **Ethereum (Solidity)**, **Web3.js**, **IPFS (Pinata)**, **Node.js / Express**, **MongoDB**, and **React + TypeScript**.

---

## Key Capabilities

- **Immutable Smart Contract Registry (`CertificateVerification.sol`)**: Built with OpenZeppelin `AccessControl` & `ReentrancyGuard`. Anchors SHA-256 PDF fingerprints, IPFS CIDs, issuer wallet addresses, timestamps, and permanent revocation states with **zero on-chain PII**.
- **2-Phase Non-Custodial MetaMask Issuance**: Generates institutional A4 PDFs embedded with QR codes, calculates SHA-256, pins to Pinata IPFS, signs via MetaMask (`Web3.js`), and independently validates the Ethereum receipt on the backend before persisting records.
- **Multi-Modal Public Verification (`/verify` & `/verify/:certificateId`)**:
  - Verify by **Certificate ID**
  - Verify by **QR Code** (live camera scan or QR image upload)
  - Verify by **PDF File Upload** with byte-level **Tamper Detection** (`VERIFIED`, `TAMPERED`, `REVOKED`, `INVALID`)
- **Role-Based Portals**:
  - **Administrator Console**: Live telemetry charts, issuance studio, student registry, certificate table, and permanent on-chain revocation.
  - **Student Portal**: Credential gallery, PDF downloads, QR share links, and public-name privacy toggle.
  - **Public / Verifier Portal**: Zero-friction credential verification with Etherscan and IPFS proof links.

---

## Monorepo Architecture

```text
student-certificate-verification-system/
├── blockchain/          # Solidity smart contracts, Hardhat scripts & Mocha/Chai tests
├── server/              # Express + TypeScript REST API, PDFKit, Pinata IPFS, Web3.js, Jest tests
├── client/              # React + Vite + Tailwind + Framer Motion + Web3.js SPA + Vitest & Playwright
├── docs/                # Architecture, API reference, smart contract specs & deployment guide
└── .github/workflows/   # Automated CI pipeline
```

---

## Quick Start (Local Development)

### 1. Prerequisites

- Node.js >= 20
- npm >= 10
- MetaMask browser extension (optional; server-relayed signer mode is available for local testing)

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

Copy `.env.example` to `.env` at the repository root and configure your MongoDB, Pinata IPFS, and Ethereum Sepolia or local Hardhat RPC settings.

### 4. Compile & Test Smart Contracts

```bash
npm run compile --workspace=blockchain
npm run test:blockchain
```

### 5. Run Full-Stack Locally

```bash
# Terminal 1: Start local Ethereum Hardhat node
npm run node --workspace=blockchain

# Terminal 2: Deploy contract to localhost (exports ABI & address to server and client)
npm run deploy:local

# Terminal 3: Start backend + frontend dev servers
npm run dev:app
```

---

## Testing & Quality Commands

| Command                   | Scope                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run test:blockchain` | Hardhat smart contract suite (19 tests covering all issuance, verification & revocation cases) |
| `npm run test:server`     | Jest + Supertest + MongoMemoryServer API integration suite                                     |
| `npm run test:client`     | Vitest + React Testing Library UI suite                                                        |
| `npm run test:e2e`        | Playwright end-to-end browser verification specs                                               |
| `npm run lint`            | ESLint & TypeScript strict type-checking across all workspaces                                 |
| `npm run build`           | Production build for smart contracts, Express server, and Vite frontend                        |

---

## Documentation

- [System Architecture](docs/architecture.md)
- [REST API Documentation](docs/api-documentation.md)
- [Smart Contract Engineering](docs/smart-contracts.md)
- [Production Deployment Guide](docs/deployment-guide.md)

---

## Repository

`https://github.com/Sriharsha-05/Student-Certificate-Verification-System.git`

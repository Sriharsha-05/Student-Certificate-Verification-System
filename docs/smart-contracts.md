# Smart Contract Engineering — `CertificateVerification.sol`

## Overview

`CertificateVerification` is built with **Solidity 0.8.24** and inherits OpenZeppelin's `AccessControl` and `ReentrancyGuard`.

- **`DEFAULT_ADMIN_ROLE`**: Granted to the deployer/institutional super-admin. Manages `ISSUER_ROLE` authorization and may revoke any certificate in emergencies.
- **`ISSUER_ROLE`**: Granted to authorized university registrar wallets. Allows issuing certificates and revoking certificates issued by that address.

## Data Model

```solidity
struct Certificate {
    bytes32 certificateHash;
    string certificateId;
    string ipfsCID;
    address issuer;
    bool isRevoked;
    uint256 issuedAt;
    uint256 revokedAt;
    string revocationReason;
}
```

Certificates are keyed by `keccak256(bytes(certificateId))`. A secondary index `_hashToIdKey[certificateHash]` guarantees duplicate document hashes cannot be re-registered under another ID and enables direct `verifyByHash(bytes32)` verification without knowing the ID.

## Security Controls

- **Custom Errors** (`CertificateAlreadyExists`, `CertificateHashAlreadyRegistered`, `UnauthorizedRevocation`, `CertificateNotFound`, `CertificateAlreadyRevoked`, `InvalidCertificateHash`, etc.) reduce gas consumption and surface clear revert reasons.
- **No On-Chain PII:** Student names, emails, and grades are intentionally excluded.
- **Permanent Revocation:** Once `isRevoked` transitions to `true`, it cannot be silently reverted.

## Running Hardhat Commands

```bash
cd blockchain
npm run compile
npm test
npm run deploy:local
npm run deploy:sepolia
```

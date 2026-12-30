# REST API Documentation

Base URL: `/api`

All JSON responses follow a unified envelope:

```json
{
  "success": true,
  "message": "Human-readable description",
  "data": {}
}
```

## Authentication Endpoints (`/api/auth`)

| Method  | Path             | Auth   | Description                                                            |
| ------- | ---------------- | ------ | ---------------------------------------------------------------------- |
| `POST`  | `/auth/register` | Public | Register a `STUDENT` or `VERIFIER` account (`ADMIN` blocked publicly). |
| `POST`  | `/auth/login`    | Public | Authenticate email + password and issue JWT bearer token.              |
| `GET`   | `/auth/me`       | JWT    | Retrieve authenticated user profile.                                   |
| `PATCH` | `/auth/profile`  | JWT    | Update profile institution, department, or wallet address.             |

## Certificate Endpoints (`/api/certificates`)

| Method   | Path                                      | Auth / Role                           | Description                                                                                |
| -------- | ----------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `POST`   | `/certificates/prepare`                   | `ADMIN`                               | Validate payload, generate PDF + QR, calculate SHA-256, upload to IPFS, store draft.       |
| `POST`   | `/certificates/finalize`                  | `ADMIN`                               | Verify Ethereum tx receipt + on-chain state and commit `Certificate` record.               |
| `DELETE` | `/certificates/draft/:certificateId`      | `ADMIN`                               | Discard draft and unpin temporary IPFS object if MetaMask tx was aborted.                  |
| `POST`   | `/certificates`                           | `ADMIN`                               | Single-step issuance using optional server-relayed signer (`ENABLE_RELAYED_SIGNING=true`). |
| `POST`   | `/certificates/:certificateId/revoke`     | `ADMIN`                               | Permanently revoke certificate on-chain and update index.                                  |
| `GET`    | `/certificates/my`                        | Authenticated                         | Fetch certificates belonging to the signed-in student (`?search=&status=`).                |
| `GET`    | `/certificates/:certificateId`            | Owner or `ADMIN`                      | Retrieve full credential proof and QR data URL.                                            |
| `GET`    | `/certificates/:certificateId/download`   | Owner / `ADMIN` / Public if permitted | Stream PDF from IPFS with `X-Certificate-Hash` header.                                     |
| `PATCH`  | `/certificates/:certificateId/visibility` | Owner or `ADMIN`                      | Toggle `allowPublicNameDisplay` privacy control.                                           |

## Public Verification & Telemetry (`/api/verify`, `/api/stats`)

| Method | Path                     | Auth   | Description                                                                   |
| ------ | ------------------------ | ------ | ----------------------------------------------------------------------------- |
| `GET`  | `/verify/:certificateId` | Public | Verify credential by ID or QR scan (`?method=ID\|QR`).                        |
| `POST` | `/verify/upload`         | Public | Multipart `file` (PDF max 5 MB) + optional `certificateId` hash verification. |
| `GET`  | `/stats/public`          | Public | Live database counts + Ethereum RPC status.                                   |
| `GET`  | `/health`                | Public | API & blockchain health probe.                                                |

## Admin Analytics & Directory (`/api/admin`)

| Method | Path                  | Auth / Role | Description                                                               |
| ------ | --------------------- | ----------- | ------------------------------------------------------------------------- |
| `GET`  | `/admin/analytics`    | `ADMIN`     | KPIs, 6-month issuance/verification series, recent transactions.          |
| `GET`  | `/admin/certificates` | `ADMIN`     | Paginated searchable certificate table (`?search=&status=&page=&limit=`). |
| `GET`  | `/admin/students`     | `ADMIN`     | Student directory with active/revoked credential counts.                  |
| `GET`  | `/admin/transactions` | `ADMIN`     | Blockchain `ISSUE` and `REVOKE` audit ledger.                             |

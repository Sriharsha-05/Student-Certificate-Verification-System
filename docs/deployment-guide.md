# Production Deployment Guide

## 1. MongoDB Atlas Setup

1. Create a free/dedicated M0+ cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions on database `certichain`.
3. Configure Network Access (`0.0.0.0/0` for Render dynamic egress or static outbound IPs).
4. Copy the connection string into `MONGODB_URI`.

## 2. Pinata IPFS Setup

1. Create an account on [Pinata](https://www.pinata.cloud/).
2. Generate an API Key / JWT with `pinFileToIPFS` and `unpin` permissions.
3. Set `IPFS_MODE=pinata`, `PINATA_JWT=<your-jwt>`, and `PINATA_GATEWAY_URL=https://gateway.pinata.cloud` in backend env vars.

## 3. Ethereum Sepolia Smart Contract Deployment

1. Obtain a Sepolia RPC URL (Alchemy or Infura) and fund your deployer wallet with Sepolia ETH.
2. In `.env`, configure `SEPOLIA_RPC_URL`, `DEPLOYER_PRIVATE_KEY`, and optionally `ETHERSCAN_API_KEY`.
3. Deploy:
   ```bash
   npm run deploy:sepolia
   ```
4. Copy the deployed contract address into `CONTRACT_ADDRESS` (server) and `VITE_CONTRACT_ADDRESS` (client), and set `CHAIN_ID=11155111` / `VITE_CHAIN_ID=11155111`.

## 4. Backend Deployment on Render

- Root Directory: `server`
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Set environment variables: `NODE_ENV=production`, `PORT=5000`, `MONGODB_URI`, `JWT_SECRET` (32+ random chars), `CLIENT_URL`, `CORS_ORIGIN`, `ETHEREUM_RPC_URL`, `CONTRACT_ADDRESS`, `CHAIN_ID=11155111`, `IPFS_MODE=pinata`, `PINATA_JWT`.

## 5. Frontend Deployment on Vercel

- Root Directory: `client`
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Set public environment variables (`VITE_API_BASE_URL`, `VITE_CONTRACT_ADDRESS`, `VITE_CHAIN_ID=11155111`, `VITE_NETWORK_NAME=Ethereum Sepolia`, `VITE_ETHERSCAN_BASE_URL=https://sepolia.etherscan.io`, `VITE_IPFS_GATEWAY_URL=https://gateway.pinata.cloud/ipfs`).

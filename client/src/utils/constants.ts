import contractArtifact from '../contracts/CertificateVerification.json';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS || contractArtifact.address || '';

export const TARGET_CHAIN_ID = Number(
  import.meta.env.VITE_CHAIN_ID || contractArtifact.chainId || 31337,
);

export const NETWORK_NAME =
  import.meta.env.VITE_NETWORK_NAME ||
  (TARGET_CHAIN_ID === 11155111 ? 'Ethereum Sepolia' : 'Localhost Hardhat');

export const ETHERSCAN_BASE_URL =
  import.meta.env.VITE_ETHERSCAN_BASE_URL || 'https://sepolia.etherscan.io';

export const IPFS_GATEWAY_BASE =
  import.meta.env.VITE_IPFS_GATEWAY_URL || 'https://gateway.pinata.cloud/ipfs';

export const TOKEN_STORAGE_KEY = 'certichain_jwt_token';
export const USER_STORAGE_KEY = 'certichain_user';

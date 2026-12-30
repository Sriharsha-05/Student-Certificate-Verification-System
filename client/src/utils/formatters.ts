import { ETHERSCAN_BASE_URL } from './constants';

export function truncateMiddle(value: string, head = 8, tail = 6): string {
  if (!value) return '';
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

export function formatDate(value?: string | Date): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(value?: string | Date): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getEtherscanTxUrl(txHash?: string, chainId?: number): string | null {
  if (!txHash) return null;
  if (chainId === 11155111 || !chainId) {
    return `${ETHERSCAN_BASE_URL.replace(/\/$/, '')}/tx/${txHash}`;
  }
  return `${ETHERSCAN_BASE_URL.replace(/\/$/, '')}/tx/${txHash}`;
}

export function getNetworkLabel(chainId?: number | null): string {
  if (!chainId) return 'Disconnected';
  if (chainId === 11155111) return 'Sepolia Testnet';
  if (chainId === 31337) return 'Hardhat Local (31337)';
  if (chainId === 1) return 'Ethereum Mainnet';
  return `Chain #${chainId}`;
}

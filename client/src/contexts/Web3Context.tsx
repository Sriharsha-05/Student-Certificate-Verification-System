/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { web3Service } from '../services/web3Service';
import { TARGET_CHAIN_ID } from '../utils/constants';

interface Web3ContextValue {
  account: string | null;
  chainId: number | null;
  isAuthorizedIssuer: boolean;
  isConnecting: boolean;
  hasProvider: boolean;
  isWrongNetwork: boolean;
  connect: () => Promise<string>;
  disconnect: () => void;
  switchToTargetNetwork: () => Promise<void>;
  checkIssuerPermission: (contractAddress?: string) => Promise<boolean>;
}

const Web3Context = createContext<Web3ContextValue | undefined>(undefined);

export const Web3Provider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isAuthorizedIssuer, setIsAuthorizedIssuer] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const hasProvider = web3Service.hasWalletProvider();

  const checkIssuerPermission = useCallback(
    async (contractAddress?: string) => {
      if (!account) {
        setIsAuthorizedIssuer(false);
        return false;
      }
      try {
        const authorized = await web3Service.isAuthorizedIssuer(account, contractAddress);
        setIsAuthorizedIssuer(authorized);
        return authorized;
      } catch {
        setIsAuthorizedIssuer(false);
        return false;
      }
    },
    [account],
  );

  const connect = useCallback(async () => {
    setIsConnecting(true);
    try {
      const res = await web3Service.connectWallet();
      setAccount(res.address);
      setChainId(res.chainId);
      const authorized = await web3Service.isAuthorizedIssuer(res.address).catch(() => false);
      setIsAuthorizedIssuer(authorized);
      return res.address;
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setAccount(null);
    setChainId(null);
    setIsAuthorizedIssuer(false);
  }, []);

  const switchToTargetNetwork = useCallback(async () => {
    await web3Service.switchNetwork(TARGET_CHAIN_ID);
    if (window.ethereum) {
      const hex = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
      setChainId(Number.parseInt(hex, 16));
    }
  }, []);

  useEffect(() => {
    const ethereum = window.ethereum;
    if (!ethereum?.on) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? (accounts as string[]) : [];
      if (list.length === 0) {
        disconnect();
      } else {
        setAccount(list[0].toLowerCase());
      }
    };

    const handleChainChanged = (hexChainId: unknown) => {
      if (typeof hexChainId === 'string') {
        setChainId(Number.parseInt(hexChainId, 16));
      }
    };

    ethereum.on('accountsChanged', handleAccountsChanged);
    ethereum.on('chainChanged', handleChainChanged);
    return () => {
      ethereum.removeListener?.('accountsChanged', handleAccountsChanged);
      ethereum.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [disconnect]);

  useEffect(() => {
    if (account) {
      checkIssuerPermission();
    }
  }, [account, chainId, checkIssuerPermission]);

  return (
    <Web3Context.Provider
      value={{
        account,
        chainId,
        isAuthorizedIssuer,
        isConnecting,
        hasProvider,
        isWrongNetwork: Boolean(account && chainId && chainId !== TARGET_CHAIN_ID),
        connect,
        disconnect,
        switchToTargetNetwork,
        checkIssuerPermission,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};

export function useWeb3(): Web3ContextValue {
  const ctx = useContext(Web3Context);
  if (!ctx) throw new Error('useWeb3 must be used inside Web3Provider');
  return ctx;
}

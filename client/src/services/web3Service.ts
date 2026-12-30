import { Web3, ContractAbi } from 'web3';
import contractArtifact from '../contracts/CertificateVerification.json';
import { CONTRACT_ADDRESS, TARGET_CHAIN_ID } from '../utils/constants';

export interface EthereumProvider {
  isMetaMask?: boolean;
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export const web3Service = {
  hasWalletProvider(): boolean {
    return typeof window !== 'undefined' && Boolean(window.ethereum);
  },

  getContractAddress(overrideAddress?: string): string {
    return overrideAddress || CONTRACT_ADDRESS;
  },

  async connectWallet(): Promise<{ address: string; chainId: number }> {
    if (!window.ethereum) {
      throw new Error(
        'MetaMask extension not detected. Please install MetaMask to sign transactions.',
      );
    }
    const accounts = (await window.ethereum.request({
      method: 'eth_requestAccounts',
    })) as string[];

    if (!accounts || accounts.length === 0) {
      throw new Error('No Ethereum account selected in MetaMask.');
    }

    const chainIdHex = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
    const chainId = Number.parseInt(chainIdHex, 16);

    return {
      address: accounts[0].toLowerCase(),
      chainId,
    };
  },

  async switchNetwork(targetChainId = TARGET_CHAIN_ID): Promise<void> {
    if (!window.ethereum) {
      throw new Error('MetaMask extension not detected.');
    }
    const hexChainId = `0x${targetChainId.toString(16)}`;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: hexChainId }],
      });
    } catch (error: unknown) {
      const errObj = error as { code?: number };
      if (errObj?.code === 4902 && targetChainId === 11155111) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: '0xaa36a7',
              chainName: 'Ethereum Sepolia Testnet',
              nativeCurrency: { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 },
              rpcUrls: ['https://rpc.sepolia.org'],
              blockExplorerUrls: ['https://sepolia.etherscan.io'],
            },
          ],
        });
        return;
      }
      throw error;
    }
  },

  async isAuthorizedIssuer(accountAddress: string, contractAddress?: string): Promise<boolean> {
    const resolvedContract = this.getContractAddress(contractAddress);
    if (!window.ethereum || !resolvedContract) return false;

    const web3 = new Web3(window.ethereum as never);
    const contract = new web3.eth.Contract(contractArtifact.abi as ContractAbi, resolvedContract);
    const authorized = await contract.methods.isAuthorizedIssuer(accountAddress).call();
    return Boolean(authorized);
  },

  async issueCertificateWithMetaMask(params: {
    account: string;
    certificateHash: string;
    certificateId: string;
    ipfsCID: string;
    contractAddress?: string;
  }): Promise<{ transactionHash: string }> {
    if (!window.ethereum) {
      throw new Error('MetaMask is required to sign the issuance transaction.');
    }
    const resolvedContract = this.getContractAddress(params.contractAddress);
    if (!resolvedContract) {
      throw new Error('Smart contract address is not configured.');
    }

    const web3 = new Web3(window.ethereum as never);
    const contract = new web3.eth.Contract(contractArtifact.abi as ContractAbi, resolvedContract);

    const method = contract.methods.issueCertificate(
      params.certificateHash,
      params.certificateId,
      params.ipfsCID,
    );

    const estimatedGas = await method.estimateGas({ from: params.account });
    const receipt = await method.send({
      from: params.account,
      gas: ((estimatedGas * 120n) / 100n).toString(),
    });

    return {
      transactionHash: String(receipt.transactionHash),
    };
  },

  async revokeCertificateWithMetaMask(params: {
    account: string;
    certificateId: string;
    reason: string;
    contractAddress?: string;
  }): Promise<{ transactionHash: string }> {
    if (!window.ethereum) {
      throw new Error('MetaMask is required to sign the revocation transaction.');
    }
    const resolvedContract = this.getContractAddress(params.contractAddress);
    if (!resolvedContract) {
      throw new Error('Smart contract address is not configured.');
    }

    const web3 = new Web3(window.ethereum as never);
    const contract = new web3.eth.Contract(contractArtifact.abi as ContractAbi, resolvedContract);

    const method = contract.methods.revokeCertificate(params.certificateId, params.reason);
    const estimatedGas = await method.estimateGas({ from: params.account });
    const receipt = await method.send({
      from: params.account,
      gas: ((estimatedGas * 120n) / 100n).toString(),
    });

    return {
      transactionHash: String(receipt.transactionHash),
    };
  },
};

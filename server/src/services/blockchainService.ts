import fs from 'fs';
import path from 'path';
import { Web3, ContractAbi } from 'web3';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import defaultArtifact from '../config/CertificateVerification.json';

const ZERO_BYTES32 = '0x0000000000000000000000000000000000000000000000000000000000000000';

export interface OnChainCertificateRecord {
  certificateHash: string;
  certificateId: string;
  ipfsCID: string;
  issuer: string;
  issuedAt: number;
  isRevoked: boolean;
  revokedAt: number;
  revocationReason: string;
}

export interface OnChainVerificationResult {
  exists: boolean;
  isAuthentic: boolean;
  hashMatches: boolean;
  isRevoked: boolean;
  issuer: string;
  issuedAt: number;
  revokedAt: number;
  ipfsCID: string;
  certificateId?: string;
}

export interface VerifiedTransactionSummary {
  transactionHash: string;
  blockNumber: number;
  fromAddress: string;
  gasUsed: string;
  chainId: number;
}

function loadContractConfig(): { address: string; abi: ContractAbi; chainId: number } {
  const artifactPath = path.resolve(__dirname, '../config/CertificateVerification.json');
  let fileArtifact = defaultArtifact;
  if (fs.existsSync(artifactPath)) {
    try {
      fileArtifact = JSON.parse(fs.readFileSync(artifactPath, 'utf-8'));
    } catch {
      fileArtifact = defaultArtifact;
    }
  }
  const address = env.CONTRACT_ADDRESS || fileArtifact.address || '';
  const chainId = env.CHAIN_ID || fileArtifact.chainId || 31337;
  return {
    address,
    abi: fileArtifact.abi as ContractAbi,
    chainId,
  };
}

class BlockchainService {
  private web3Instance: Web3 | null = null;

  private getWeb3(): Web3 {
    if (!this.web3Instance) {
      this.web3Instance = new Web3(env.ETHEREUM_RPC_URL);
    }
    return this.web3Instance;
  }

  public getContractAddress(): string {
    return loadContractConfig().address;
  }

  public isConfigured(): boolean {
    const addr = this.getContractAddress();
    return Boolean(addr && /^0x[0-9a-fA-F]{40}$/.test(addr));
  }

  public getClientConfig() {
    const cfg = loadContractConfig();
    return {
      contractAddress: cfg.address,
      chainId: cfg.chainId,
      relayedSigningEnabled: Boolean(env.ENABLE_RELAYED_SIGNING && env.ISSUER_PRIVATE_KEY),
    };
  }

  private getContract() {
    const cfg = loadContractConfig();
    if (!cfg.address || !/^0x[0-9a-fA-F]{40}$/.test(cfg.address)) {
      throw new ApiError(
        503,
        'Smart contract address is not configured. Deploy CertificateVerification first.',
        'CONTRACT_NOT_CONFIGURED',
      );
    }
    const web3 = this.getWeb3();
    return {
      web3,
      contract: new web3.eth.Contract(cfg.abi, cfg.address),
      address: cfg.address,
      chainId: cfg.chainId,
    };
  }

  public async getHealthStatus(): Promise<{
    connected: boolean;
    chainId: number | null;
    blockNumber: number | null;
    contractAddress: string;
  }> {
    const contractAddress = this.getContractAddress();
    try {
      const web3 = this.getWeb3();
      const [chainId, blockNumber] = await Promise.all([
        web3.eth.getChainId(),
        web3.eth.getBlockNumber(),
      ]);
      return {
        connected: true,
        chainId: Number(chainId),
        blockNumber: Number(blockNumber),
        contractAddress,
      };
    } catch {
      return {
        connected: false,
        chainId: null,
        blockNumber: null,
        contractAddress,
      };
    }
  }

  public async isAuthorizedIssuer(walletAddress: string): Promise<boolean> {
    if (!/^0x[0-9a-fA-F]{40}$/.test(walletAddress)) {
      return false;
    }
    const { contract } = this.getContract();
    try {
      const result = await contract.methods.isAuthorizedIssuer(walletAddress).call();
      return Boolean(result);
    } catch (error) {
      throw new ApiError(
        503,
        `Unable to verify issuer role on-chain: ${error instanceof Error ? error.message : 'RPC error'}`,
        'BLOCKCHAIN_UNAVAILABLE',
      );
    }
  }

  public async getCertificateOnChain(
    certificateId: string,
  ): Promise<OnChainCertificateRecord | null> {
    const { contract } = this.getContract();
    try {
      const exists = Boolean(await contract.methods.certificateExists(certificateId).call());
      if (!exists) return null;

      const raw = (await contract.methods.getCertificate(certificateId).call()) as unknown as {
        certificateHash: string;
        id: string;
        ipfsCID: string;
        issuer: string;
        issuedAt: bigint | number | string;
        isRevoked: boolean;
        revokedAt: bigint | number | string;
        revocationReason: string;
      };

      return {
        certificateHash: String(raw.certificateHash).toLowerCase(),
        certificateId: String(raw.id),
        ipfsCID: String(raw.ipfsCID),
        issuer: String(raw.issuer).toLowerCase(),
        issuedAt: Number(raw.issuedAt),
        isRevoked: Boolean(raw.isRevoked),
        revokedAt: Number(raw.revokedAt),
        revocationReason: String(raw.revocationReason || ''),
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        503,
        `Blockchain query failed: ${error instanceof Error ? error.message : 'RPC error'}`,
        'BLOCKCHAIN_UNAVAILABLE',
      );
    }
  }

  public async verifyCertificateOnChain(
    certificateId: string,
    documentHash?: string,
  ): Promise<OnChainVerificationResult> {
    const { contract } = this.getContract();
    try {
      const hashParam = documentHash || ZERO_BYTES32;
      const raw = (await contract.methods
        .verifyCertificate(certificateId, hashParam)
        .call()) as unknown as {
        exists: boolean;
        isAuthentic: boolean;
        hashMatches: boolean;
        isRevoked: boolean;
        issuer: string;
        issuedAt: bigint | number | string;
        revokedAt: bigint | number | string;
        ipfsCID: string;
      };

      return {
        exists: Boolean(raw.exists),
        isAuthentic: Boolean(raw.isAuthentic),
        hashMatches: Boolean(raw.hashMatches),
        isRevoked: Boolean(raw.isRevoked),
        issuer: String(raw.issuer).toLowerCase(),
        issuedAt: Number(raw.issuedAt),
        revokedAt: Number(raw.revokedAt),
        ipfsCID: String(raw.ipfsCID || ''),
        certificateId,
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        503,
        `Blockchain verification failed: ${error instanceof Error ? error.message : 'RPC error'}`,
        'BLOCKCHAIN_UNAVAILABLE',
      );
    }
  }

  public async verifyByHashOnChain(documentHash: string): Promise<OnChainVerificationResult> {
    const { contract } = this.getContract();
    try {
      const raw = (await contract.methods.verifyByHash(documentHash).call()) as unknown as {
        exists: boolean;
        isAuthentic: boolean;
        isRevoked: boolean;
        certificateId: string;
        issuer: string;
        issuedAt: bigint | number | string;
        revokedAt: bigint | number | string;
        ipfsCID: string;
      };

      return {
        exists: Boolean(raw.exists),
        isAuthentic: Boolean(raw.isAuthentic),
        hashMatches: Boolean(raw.exists),
        isRevoked: Boolean(raw.isRevoked),
        certificateId: String(raw.certificateId || ''),
        issuer: String(raw.issuer).toLowerCase(),
        issuedAt: Number(raw.issuedAt),
        revokedAt: Number(raw.revokedAt),
        ipfsCID: String(raw.ipfsCID || ''),
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        503,
        `Blockchain hash lookup failed: ${error instanceof Error ? error.message : 'RPC error'}`,
        'BLOCKCHAIN_UNAVAILABLE',
      );
    }
  }

  /**
   * Independently confirms an externally signed MetaMask transaction receipt AND matches
   * the resulting on-chain Certificate state against the backend-prepared hash and CID.
   */
  public async verifyIssuedTransaction(params: {
    txHash: string;
    expectedCertificateId: string;
    expectedCertificateHash: string;
    expectedIpfsCID: string;
  }): Promise<VerifiedTransactionSummary> {
    const { web3, address, chainId } = this.getContract();

    let receipt;
    try {
      receipt = await web3.eth.getTransactionReceipt(params.txHash);
    } catch (error) {
      throw new ApiError(
        502,
        `Unable to inspect transaction receipt: ${error instanceof Error ? error.message : 'RPC error'}`,
        'TX_INSPECTION_FAILED',
      );
    }

    if (!receipt) {
      throw new ApiError(
        400,
        'Transaction receipt not found on Ethereum yet. Wait for block confirmation and retry.',
        'TX_NOT_CONFIRMED',
      );
    }

    if (BigInt(receipt.status) !== 1n) {
      throw new ApiError(400, 'Blockchain issuance transaction reverted or failed.', 'TX_REVERTED');
    }

    if (!receipt.to || receipt.to.toLowerCase() !== address.toLowerCase()) {
      throw new ApiError(
        400,
        'Transaction target does not match the configured CertificateVerification smart contract.',
        'TX_CONTRACT_MISMATCH',
      );
    }

    const onChain = await this.getCertificateOnChain(params.expectedCertificateId);
    if (!onChain) {
      throw new ApiError(
        400,
        'Certificate was not found on-chain after transaction confirmation.',
        'ONCHAIN_RECORD_MISSING',
      );
    }

    if (
      onChain.certificateHash !== params.expectedCertificateHash.toLowerCase() ||
      onChain.ipfsCID !== params.expectedIpfsCID
    ) {
      throw new ApiError(
        400,
        'On-chain certificate hash or IPFS CID does not match the prepared credential.',
        'ONCHAIN_DATA_MISMATCH',
      );
    }

    return {
      transactionHash: params.txHash.toLowerCase(),
      blockNumber: Number(receipt.blockNumber),
      fromAddress: String(receipt.from || onChain.issuer).toLowerCase(),
      gasUsed: String(receipt.gasUsed ?? '0'),
      chainId,
    };
  }

  public async verifyRevokedTransaction(params: {
    txHash: string;
    expectedCertificateId: string;
  }): Promise<VerifiedTransactionSummary & { revokedAt: number }> {
    const { web3, address, chainId } = this.getContract();

    const receipt = await web3.eth.getTransactionReceipt(params.txHash).catch(() => null);
    if (!receipt || BigInt(receipt.status) !== 1n) {
      throw new ApiError(400, 'Revocation transaction failed or is not confirmed.', 'TX_REVERTED');
    }
    if (!receipt.to || receipt.to.toLowerCase() !== address.toLowerCase()) {
      throw new ApiError(
        400,
        'Transaction did not target CertificateVerification contract.',
        'TX_CONTRACT_MISMATCH',
      );
    }

    const onChain = await this.getCertificateOnChain(params.expectedCertificateId);
    if (!onChain || !onChain.isRevoked) {
      throw new ApiError(
        400,
        'Certificate does not appear revoked on-chain.',
        'NOT_REVOKED_ONCHAIN',
      );
    }

    return {
      transactionHash: params.txHash.toLowerCase(),
      blockNumber: Number(receipt.blockNumber),
      fromAddress: String(receipt.from).toLowerCase(),
      gasUsed: String(receipt.gasUsed ?? '0'),
      chainId,
      revokedAt: onChain.revokedAt,
    };
  }

  /**
   * Optional server-relayed signing for automated workflows when ENABLE_RELAYED_SIGNING=true.
   * Private key remains strictly server-side and is never exposed to clients.
   */
  public async issueCertificateRelayed(params: {
    certificateHash: string;
    certificateId: string;
    ipfsCID: string;
  }): Promise<VerifiedTransactionSummary> {
    if (!env.ENABLE_RELAYED_SIGNING || !env.ISSUER_PRIVATE_KEY) {
      throw new ApiError(
        400,
        'Server-relayed signing is disabled. Sign the transaction with an authorized MetaMask wallet.',
        'RELAYED_SIGNING_DISABLED',
      );
    }

    const { web3, contract, chainId } = this.getContract();
    const pk = env.ISSUER_PRIVATE_KEY.startsWith('0x')
      ? env.ISSUER_PRIVATE_KEY
      : `0x${env.ISSUER_PRIVATE_KEY}`;
    const account = web3.eth.accounts.privateKeyToAccount(pk);
    web3.eth.accounts.wallet.add(account);

    try {
      const method = contract.methods.issueCertificate(
        params.certificateHash,
        params.certificateId,
        params.ipfsCID,
      );
      const gas = await method.estimateGas({ from: account.address });
      const receipt = await method.send({
        from: account.address,
        gas: ((gas * 120n) / 100n).toString(),
      });

      return {
        transactionHash: String(receipt.transactionHash).toLowerCase(),
        blockNumber: Number(receipt.blockNumber),
        fromAddress: account.address.toLowerCase(),
        gasUsed: String(receipt.gasUsed ?? '0'),
        chainId,
      };
    } catch (error) {
      throw new ApiError(
        502,
        `Blockchain issuance failed: ${error instanceof Error ? error.message : 'Transaction reverted'}`,
        'BLOCKCHAIN_TX_FAILED',
      );
    } finally {
      web3.eth.accounts.wallet.remove(account.address);
    }
  }

  public async revokeCertificateRelayed(params: {
    certificateId: string;
    reason: string;
  }): Promise<VerifiedTransactionSummary & { revokedAt: number }> {
    if (!env.ENABLE_RELAYED_SIGNING || !env.ISSUER_PRIVATE_KEY) {
      throw new ApiError(
        400,
        'Server-relayed signing is disabled. Sign the revocation transaction via MetaMask.',
        'RELAYED_SIGNING_DISABLED',
      );
    }

    const { web3, contract, chainId } = this.getContract();
    const pk = env.ISSUER_PRIVATE_KEY.startsWith('0x')
      ? env.ISSUER_PRIVATE_KEY
      : `0x${env.ISSUER_PRIVATE_KEY}`;
    const account = web3.eth.accounts.privateKeyToAccount(pk);
    web3.eth.accounts.wallet.add(account);

    try {
      const method = contract.methods.revokeCertificate(params.certificateId, params.reason);
      const gas = await method.estimateGas({ from: account.address });
      const receipt = await method.send({
        from: account.address,
        gas: ((gas * 120n) / 100n).toString(),
      });

      const onChain = await this.getCertificateOnChain(params.certificateId);
      return {
        transactionHash: String(receipt.transactionHash).toLowerCase(),
        blockNumber: Number(receipt.blockNumber),
        fromAddress: account.address.toLowerCase(),
        gasUsed: String(receipt.gasUsed ?? '0'),
        chainId,
        revokedAt: onChain?.revokedAt ?? Math.floor(Date.now() / 1000),
      };
    } catch (error) {
      throw new ApiError(
        502,
        `Blockchain revocation failed: ${error instanceof Error ? error.message : 'Transaction reverted'}`,
        'BLOCKCHAIN_TX_FAILED',
      );
    } finally {
      web3.eth.accounts.wallet.remove(account.address);
    }
  }
}

export const blockchainService = new BlockchainService();

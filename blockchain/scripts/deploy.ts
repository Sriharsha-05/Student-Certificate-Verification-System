import { ethers, artifacts, network } from 'hardhat';
import * as fs from 'fs';
import * as path from 'path';

async function main(): Promise<void> {
  const [deployer] = await ethers.getSigners();
  console.log(`Deploying CertificateVerification to network "${network.name}"...`);
  console.log(`Deployer / Initial Admin address: ${deployer.address}`);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Deployer balance: ${ethers.formatEther(balance)} ETH`);

  const Factory = await ethers.getContractFactory('CertificateVerification');
  const contract = await Factory.deploy(deployer.address);
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  const deployTx = contract.deploymentTransaction();
  console.log(`CertificateVerification deployed at: ${contractAddress}`);
  if (deployTx) {
    console.log(`Deployment tx hash: ${deployTx.hash}`);
  }

  // Export ABI and deployment metadata to server and client shared contract artifacts
  const artifact = await artifacts.readArtifact('CertificateVerification');
  const deploymentPayload = {
    contractName: 'CertificateVerification',
    network: network.name,
    chainId: Number(network.config.chainId ?? 31337),
    address: contractAddress,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    abi: artifact.abi,
  };

  const exportTargets = [
    path.resolve(__dirname, '../deployments', `${network.name}.json`),
    path.resolve(__dirname, '../../server/src/config/CertificateVerification.json'),
    path.resolve(__dirname, '../../client/src/contracts/CertificateVerification.json'),
  ];

  for (const target of exportTargets) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(deploymentPayload, null, 2), 'utf-8');
    console.log(`Exported deployment artifact -> ${target}`);
  }
}

main().catch((error) => {
  console.error('Deployment failed:', error);
  process.exitCode = 1;
});

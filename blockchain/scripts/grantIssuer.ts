import { ethers } from 'hardhat';

async function main(): Promise<void> {
  const contractAddress = process.env.CONTRACT_ADDRESS;
  const issuerAddress = process.env.ISSUER_ADDRESS;

  if (!contractAddress || !issuerAddress) {
    throw new Error('Both CONTRACT_ADDRESS and ISSUER_ADDRESS environment variables are required.');
  }

  const [admin] = await ethers.getSigners();
  console.log(`Admin signer: ${admin.address}`);

  const contract = await ethers.getContractAt('CertificateVerification', contractAddress, admin);
  const tx = await contract.grantIssuerRole(issuerAddress);
  console.log(`Submitted grantIssuerRole tx: ${tx.hash}`);
  await tx.wait();

  const authorized = await contract.isAuthorizedIssuer(issuerAddress);
  console.log(`Address ${issuerAddress} authorized issuer status: ${authorized}`);
}

main().catch((error) => {
  console.error('Failed to grant issuer role:', error);
  process.exitCode = 1;
});

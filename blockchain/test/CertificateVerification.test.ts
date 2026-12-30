import { expect } from 'chai';
import { ethers } from 'hardhat';
import { CertificateVerification } from '../typechain-types';
import { HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/signers';

describe('CertificateVerification Smart Contract', function () {
  let contract: CertificateVerification;
  let admin: HardhatEthersSigner;
  let authorizedIssuer: HardhatEthersSigner;
  let secondIssuer: HardhatEthersSigner;
  let unauthorizedUser: HardhatEthersSigner;

  const sampleCertId = 'SCVS-2025-0001';
  const sampleIpfsCID = 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG';
  const sampleHash = ethers.keccak256(ethers.toUtf8Bytes('sample-certificate-pdf-v1'));
  const tamperedHash = ethers.keccak256(ethers.toUtf8Bytes('tampered-certificate-pdf-v1'));

  beforeEach(async function () {
    [admin, authorizedIssuer, secondIssuer, unauthorizedUser] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory('CertificateVerification');
    contract = (await Factory.deploy(admin.address)) as unknown as CertificateVerification;
    await contract.waitForDeployment();

    await contract.connect(admin).grantIssuerRole(authorizedIssuer.address);
  });

  describe('Deployment & Role Management', function () {
    it('sets initial admin and issuer roles properly', async function () {
      expect(await contract.isAuthorizedIssuer(admin.address)).to.equal(true);
      expect(await contract.isAuthorizedIssuer(authorizedIssuer.address)).to.equal(true);
      expect(await contract.isAuthorizedIssuer(unauthorizedUser.address)).to.equal(false);
    });

    it('rejects zero address on constructor and role management', async function () {
      const Factory = await ethers.getContractFactory('CertificateVerification');
      await expect(Factory.deploy(ethers.ZeroAddress)).to.be.revertedWithCustomError(
        contract,
        'InvalidAddress',
      );

      await expect(
        contract.connect(admin).grantIssuerRole(ethers.ZeroAddress),
      ).to.be.revertedWithCustomError(contract, 'InvalidAddress');

      await expect(
        contract.connect(admin).revokeIssuerRole(ethers.ZeroAddress),
      ).to.be.revertedWithCustomError(contract, 'InvalidAddress');
    });

    it('allows admin to revoke issuer role and prevents non-admins from granting roles', async function () {
      await expect(contract.connect(unauthorizedUser).grantIssuerRole(secondIssuer.address)).to.be
        .reverted;

      await contract.connect(admin).revokeIssuerRole(authorizedIssuer.address);
      expect(await contract.isAuthorizedIssuer(authorizedIssuer.address)).to.equal(false);
    });
  });

  describe('1. Successful Certificate Issuance', function () {
    it('issues a certificate, stores fields accurately, updates counters, and emits event', async function () {
      const tx = await contract
        .connect(authorizedIssuer)
        .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID);

      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt!.blockNumber);

      await expect(tx)
        .to.emit(contract, 'CertificateIssued')
        .withArgs(
          ethers.keccak256(ethers.toUtf8Bytes(sampleCertId)),
          sampleCertId,
          sampleHash,
          sampleIpfsCID,
          authorizedIssuer.address,
          block!.timestamp,
        );

      expect(await contract.certificateExists(sampleCertId)).to.equal(true);
      expect(await contract.getTotalCertificates()).to.equal(1n);

      const cert = await contract.getCertificate(sampleCertId);
      expect(cert.certificateHash).to.equal(sampleHash);
      expect(cert.id).to.equal(sampleCertId);
      expect(cert.ipfsCID).to.equal(sampleIpfsCID);
      expect(cert.issuer).to.equal(authorizedIssuer.address);
      expect(cert.isRevoked).to.equal(false);
      expect(cert.revokedAt).to.equal(0n);
      expect(cert.revocationReason).to.equal('');
    });
  });

  describe('2. Duplicate Issuance Rejection', function () {
    beforeEach(async function () {
      await contract
        .connect(authorizedIssuer)
        .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID);
    });

    it('rejects duplicate certificate IDs', async function () {
      const anotherHash = ethers.keccak256(ethers.toUtf8Bytes('different-pdf'));
      await expect(
        contract
          .connect(authorizedIssuer)
          .issueCertificate(anotherHash, sampleCertId, sampleIpfsCID),
      )
        .to.be.revertedWithCustomError(contract, 'CertificateAlreadyExists')
        .withArgs(sampleCertId);
    });

    it('rejects duplicate certificate document hashes under a new ID', async function () {
      await expect(
        contract
          .connect(authorizedIssuer)
          .issueCertificate(sampleHash, 'SCVS-2025-9999', sampleIpfsCID),
      )
        .to.be.revertedWithCustomError(contract, 'CertificateHashAlreadyRegistered')
        .withArgs(sampleHash);
    });
  });

  describe('3. Unauthorized Issuance Rejection', function () {
    it('reverts when a non-issuer tries to issue a certificate', async function () {
      await expect(
        contract
          .connect(unauthorizedUser)
          .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID),
      ).to.be.reverted;
    });
  });

  describe('4. Successful Verification', function () {
    beforeEach(async function () {
      await contract
        .connect(authorizedIssuer)
        .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID);
    });

    it('verifies valid certificate by ID and matching document hash', async function () {
      const res = await contract.verifyCertificate(sampleCertId, sampleHash);
      expect(res.exists).to.equal(true);
      expect(res.isAuthentic).to.equal(true);
      expect(res.hashMatches).to.equal(true);
      expect(res.isRevoked).to.equal(false);
      expect(res.issuer).to.equal(authorizedIssuer.address);
      expect(res.ipfsCID).to.equal(sampleIpfsCID);
    });

    it('verifies valid certificate by document hash alone via verifyByHash', async function () {
      const res = await contract.verifyByHash(sampleHash);
      expect(res.exists).to.equal(true);
      expect(res.isAuthentic).to.equal(true);
      expect(res.isRevoked).to.equal(false);
      expect(res.certificateId).to.equal(sampleCertId);
      expect(res.issuer).to.equal(authorizedIssuer.address);
      expect(res.ipfsCID).to.equal(sampleIpfsCID);
    });

    it('detects tampered document hash for an existing certificate ID', async function () {
      const res = await contract.verifyCertificate(sampleCertId, tamperedHash);
      expect(res.exists).to.equal(true);
      expect(res.hashMatches).to.equal(false);
      expect(res.isAuthentic).to.equal(false);
      expect(res.isRevoked).to.equal(false);
    });
  });

  describe('5. Invalid Certificate Verification', function () {
    it('returns non-existent status for unregistered certificate IDs and hashes', async function () {
      const idRes = await contract.verifyCertificate('SCVS-UNKNOWN-404', sampleHash);
      expect(idRes.exists).to.equal(false);
      expect(idRes.isAuthentic).to.equal(false);
      expect(idRes.hashMatches).to.equal(false);

      const hashRes = await contract.verifyByHash(tamperedHash);
      expect(hashRes.exists).to.equal(false);
      expect(hashRes.isAuthentic).to.equal(false);

      await expect(contract.getCertificate('SCVS-UNKNOWN-404'))
        .to.be.revertedWithCustomError(contract, 'CertificateNotFound')
        .withArgs('SCVS-UNKNOWN-404');
    });
  });

  describe('6. Successful Revocation', function () {
    beforeEach(async function () {
      await contract
        .connect(authorizedIssuer)
        .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID);
    });

    it('allows original issuer to revoke certificate and emits CertificateRevoked', async function () {
      const reason = 'Academic misconduct substantiated by registrar';
      const tx = await contract.connect(authorizedIssuer).revokeCertificate(sampleCertId, reason);
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt!.blockNumber);

      await expect(tx)
        .to.emit(contract, 'CertificateRevoked')
        .withArgs(
          ethers.keccak256(ethers.toUtf8Bytes(sampleCertId)),
          sampleCertId,
          authorizedIssuer.address,
          reason,
          block!.timestamp,
        );

      expect(await contract.isCertificateRevoked(sampleCertId)).to.equal(true);
      expect(await contract.getTotalRevoked()).to.equal(1n);

      const cert = await contract.getCertificate(sampleCertId);
      expect(cert.isRevoked).to.equal(true);
      expect(cert.revocationReason).to.equal(reason);
    });

    it('allows super-admin to revoke a certificate issued by another issuer', async function () {
      const reason = 'Administrative audit revocation';
      await contract.connect(admin).revokeCertificate(sampleCertId, reason);
      expect(await contract.isCertificateRevoked(sampleCertId)).to.equal(true);
    });

    it('prevents double revocation', async function () {
      await contract.connect(admin).revokeCertificate(sampleCertId, 'Initial revocation');
      await expect(contract.connect(admin).revokeCertificate(sampleCertId, 'Duplicate attempt'))
        .to.be.revertedWithCustomError(contract, 'CertificateAlreadyRevoked')
        .withArgs(sampleCertId);
    });
  });

  describe('7. Unauthorized Revocation Rejection', function () {
    beforeEach(async function () {
      await contract.connect(admin).grantIssuerRole(secondIssuer.address);
      await contract
        .connect(authorizedIssuer)
        .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID);
    });

    it('rejects revocation by unauthorized users', async function () {
      await expect(
        contract.connect(unauthorizedUser).revokeCertificate(sampleCertId, 'Malicious revoke'),
      )
        .to.be.revertedWithCustomError(contract, 'UnauthorizedRevocation')
        .withArgs(unauthorizedUser.address, sampleCertId);
    });

    it('rejects revocation by a different issuer who is neither admin nor original issuer', async function () {
      await expect(
        contract.connect(secondIssuer).revokeCertificate(sampleCertId, 'Cross-issuer revoke'),
      )
        .to.be.revertedWithCustomError(contract, 'UnauthorizedRevocation')
        .withArgs(secondIssuer.address, sampleCertId);
    });
  });

  describe('8. Revoked Certificate Verification', function () {
    beforeEach(async function () {
      await contract
        .connect(authorizedIssuer)
        .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID);
      await contract
        .connect(authorizedIssuer)
        .revokeCertificate(sampleCertId, 'Issued with clerical error');
    });

    it('marks revoked certificates as non-authentic even when document hash matches', async function () {
      const idRes = await contract.verifyCertificate(sampleCertId, sampleHash);
      expect(idRes.exists).to.equal(true);
      expect(idRes.hashMatches).to.equal(true);
      expect(idRes.isRevoked).to.equal(true);
      expect(idRes.isAuthentic).to.equal(false);

      const hashRes = await contract.verifyByHash(sampleHash);
      expect(hashRes.exists).to.equal(true);
      expect(hashRes.isRevoked).to.equal(true);
      expect(hashRes.isAuthentic).to.equal(false);
    });
  });

  describe('9. Invalid Input Handling', function () {
    it('rejects empty/zero hash, empty ID, empty CID, and empty revocation reason', async function () {
      await expect(
        contract
          .connect(authorizedIssuer)
          .issueCertificate(ethers.ZeroHash, sampleCertId, sampleIpfsCID),
      ).to.be.revertedWithCustomError(contract, 'InvalidCertificateHash');

      await expect(
        contract.connect(authorizedIssuer).issueCertificate(sampleHash, '', sampleIpfsCID),
      ).to.be.revertedWithCustomError(contract, 'InvalidCertificateId');

      await expect(
        contract.connect(authorizedIssuer).issueCertificate(sampleHash, sampleCertId, ''),
      ).to.be.revertedWithCustomError(contract, 'InvalidIpfsCID');

      await contract
        .connect(authorizedIssuer)
        .issueCertificate(sampleHash, sampleCertId, sampleIpfsCID);

      await expect(
        contract.connect(authorizedIssuer).revokeCertificate('', 'Valid reason'),
      ).to.be.revertedWithCustomError(contract, 'InvalidCertificateId');

      await expect(
        contract.connect(authorizedIssuer).revokeCertificate(sampleCertId, ''),
      ).to.be.revertedWithCustomError(contract, 'InvalidRevocationReason');

      await expect(contract.verifyCertificate('', sampleHash)).to.be.revertedWithCustomError(
        contract,
        'InvalidCertificateId',
      );

      await expect(contract.verifyByHash(ethers.ZeroHash)).to.be.revertedWithCustomError(
        contract,
        'InvalidCertificateHash',
      );
    });

    it('rejects overly long certificate IDs and CIDs (> 128 bytes)', async function () {
      const longStr = 'A'.repeat(129);
      await expect(
        contract.connect(authorizedIssuer).issueCertificate(sampleHash, longStr, sampleIpfsCID),
      ).to.be.revertedWithCustomError(contract, 'InvalidCertificateId');

      await expect(
        contract.connect(authorizedIssuer).issueCertificate(sampleHash, sampleCertId, longStr),
      ).to.be.revertedWithCustomError(contract, 'InvalidIpfsCID');
    });
  });
});

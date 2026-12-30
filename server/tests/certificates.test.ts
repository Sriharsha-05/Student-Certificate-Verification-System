import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app';
import { User } from '../src/models/User';
import { Certificate } from '../src/models/Certificate';
import { blockchainService } from '../src/services/blockchainService';
import { computeSha256Hex } from '../src/services/hashService';

const app = createApp();

describe('Certificate Issuance, Verification & Revocation API', () => {
  const contractAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
  const issuerWallet = '0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266';

  let adminToken: string;
  let studentToken: string;

  // In-memory mock blockchain ledger for deterministic Supertest integration tests
  const onChainLedger = new Map<
    string,
    {
      certificateHash: string;
      certificateId: string;
      ipfsCID: string;
      issuer: string;
      issuedAt: number;
      isRevoked: boolean;
      revokedAt: number;
      revocationReason: string;
    }
  >();

  beforeEach(async () => {
    onChainLedger.clear();

    const adminHash = await bcrypt.hash('AdminPass123', 4);
    await User.create({
      fullName: 'Dr. Registrar',
      email: 'registrar@uni.edu',
      passwordHash: adminHash,
      role: 'ADMIN',
      institution: 'Oxford Demo Tech',
    });

    const studentHash = await bcrypt.hash('StudentPass123', 4);
    await User.create({
      fullName: 'Rohan Patel',
      email: 'rohan@student.edu',
      passwordHash: studentHash,
      role: 'STUDENT',
      studentId: 'STU-2025-077',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'registrar@uni.edu',
      password: 'AdminPass123',
    });
    adminToken = adminLogin.body.data.token;

    const studentLogin = await request(app).post('/api/auth/login').send({
      email: 'rohan@student.edu',
      password: 'StudentPass123',
    });
    studentToken = studentLogin.body.data.token;

    jest.spyOn(blockchainService, 'getContractAddress').mockReturnValue(contractAddress);
    jest.spyOn(blockchainService, 'isConfigured').mockReturnValue(true);
    jest.spyOn(blockchainService, 'getHealthStatus').mockResolvedValue({
      connected: true,
      chainId: 31337,
      blockNumber: 12,
      contractAddress,
    });

    jest
      .spyOn(blockchainService, 'issueCertificateRelayed')
      .mockImplementation(async ({ certificateHash, certificateId, ipfsCID }) => {
        onChainLedger.set(certificateId, {
          certificateHash: certificateHash.toLowerCase(),
          certificateId,
          ipfsCID,
          issuer: issuerWallet,
          issuedAt: Math.floor(Date.now() / 1000),
          isRevoked: false,
          revokedAt: 0,
          revocationReason: '',
        });
        return {
          transactionHash: '0x' + 'a'.repeat(64),
          blockNumber: 101,
          fromAddress: issuerWallet,
          gasUsed: '180000',
          chainId: 31337,
        };
      });

    jest
      .spyOn(blockchainService, 'revokeCertificateRelayed')
      .mockImplementation(async ({ certificateId, reason }) => {
        const record = onChainLedger.get(certificateId);
        if (!record) throw new Error('Not found on-chain');
        const revokedAt = Math.floor(Date.now() / 1000);
        record.isRevoked = true;
        record.revokedAt = revokedAt;
        record.revocationReason = reason;
        return {
          transactionHash: '0x' + 'b'.repeat(64),
          blockNumber: 105,
          fromAddress: issuerWallet,
          gasUsed: '95000',
          chainId: 31337,
          revokedAt,
        };
      });

    jest
      .spyOn(blockchainService, 'getCertificateOnChain')
      .mockImplementation(async (certificateId: string) => {
        return onChainLedger.get(certificateId) ?? null;
      });

    jest
      .spyOn(blockchainService, 'verifyByHashOnChain')
      .mockImplementation(async (documentHash: string) => {
        const match = Array.from(onChainLedger.values()).find(
          (item) => item.certificateHash === documentHash.toLowerCase(),
        );
        if (!match) {
          return {
            exists: false,
            isAuthentic: false,
            hashMatches: false,
            isRevoked: false,
            issuer: '0x0000000000000000000000000000000000000000',
            issuedAt: 0,
            revokedAt: 0,
            ipfsCID: '',
            certificateId: '',
          };
        }
        return {
          exists: true,
          isAuthentic: !match.isRevoked,
          hashMatches: true,
          isRevoked: match.isRevoked,
          issuer: match.issuer,
          issuedAt: match.issuedAt,
          revokedAt: match.revokedAt,
          ipfsCID: match.ipfsCID,
          certificateId: match.certificateId,
        };
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('issues, downloads, verifies by ID & PDF, detects tampering, and revokes cleanly', async () => {
    // 1. Issue certificate via Admin
    const issueRes = await request(app)
      .post('/api/certificates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        studentFullName: 'Rohan Patel',
        studentId: 'STU-2025-077',
        studentEmail: 'rohan@student.edu',
        universityName: 'Oxford Demo Tech',
        degreeCourse: 'Bachelor of Technology in Computer Science',
        department: 'Computer Science',
        graduationYear: 2025,
        certificateTitle: 'Bachelor of Technology',
        issueDate: '2025-06-15',
        certificateId: 'SCVS-2025-TEST001',
      });

    expect(issueRes.status).toBe(201);
    expect(issueRes.body.data.certificate.certificateId).toBe('SCVS-2025-TEST001');
    expect(issueRes.body.data.certificate.status).toBe('ACTIVE');

    // 2. Student retrieves personal certificate gallery
    const myRes = await request(app)
      .get('/api/certificates/my')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(myRes.status).toBe(200);
    expect(myRes.body.data.certificates).toHaveLength(1);

    // 3. Download exact generated PDF
    const downloadRes = await request(app)
      .get('/api/certificates/SCVS-2025-TEST001/download')
      .set('Authorization', `Bearer ${studentToken}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    expect(downloadRes.status).toBe(200);
    const pdfBuffer = downloadRes.body as Buffer;
    expect(pdfBuffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(computeSha256Hex(pdfBuffer)).toBe(issueRes.body.data.certificate.certificateHash);

    // 4. Public verification by ID -> VERIFIED
    const verifyIdRes = await request(app).get('/api/verify/SCVS-2025-TEST001');
    expect(verifyIdRes.status).toBe(200);
    expect(verifyIdRes.body.data.status).toBe('VERIFIED');
    expect(verifyIdRes.body.data.certificate.studentFullName).toBe('Rohan Patel');

    // 5. Public verification by exact PDF upload -> VERIFIED
    const verifyPdfRes = await request(app)
      .post('/api/verify/upload')
      .attach('file', pdfBuffer, 'SCVS-2025-TEST001.pdf');

    expect(verifyPdfRes.status).toBe(200);
    expect(verifyPdfRes.body.data.status).toBe('VERIFIED');
    expect(verifyPdfRes.body.data.cryptographicProof.hashMatches).toBe(true);

    // 6. Tampered PDF upload (modifying 1 byte) -> TAMPERED
    const tamperedBuffer = Buffer.from(pdfBuffer);
    tamperedBuffer[tamperedBuffer.length - 10] = tamperedBuffer[tamperedBuffer.length - 10] ^ 0xff;
    const tamperedRes = await request(app)
      .post('/api/verify/upload')
      .field('certificateId', 'SCVS-2025-TEST001')
      .attach('file', tamperedBuffer, 'tampered.pdf');

    expect(tamperedRes.status).toBe(200);
    expect(tamperedRes.body.data.status).toBe('TAMPERED');
    expect(tamperedRes.body.data.cryptographicProof.hashMatches).toBe(false);

    // 7. Unregistered certificate -> INVALID
    const invalidRes = await request(app).get('/api/verify/SCVS-2025-DOESNOTEXIST');
    expect(invalidRes.status).toBe(200);
    expect(invalidRes.body.data.status).toBe('INVALID');

    // 8. Non-admin cannot revoke
    const studentRevoke = await request(app)
      .post('/api/certificates/SCVS-2025-TEST001/revoke')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ reason: 'Unauthorized attempt' });
    expect(studentRevoke.status).toBe(403);

    // 9. Admin revokes certificate -> immediately reflected on public verification
    const adminRevoke = await request(app)
      .post('/api/certificates/SCVS-2025-TEST001/revoke')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Grade audit correction required' });
    expect(adminRevoke.status).toBe(200);
    expect(adminRevoke.body.data.certificate.status).toBe('REVOKED');

    const verifyAfterRevoke = await request(app).get('/api/verify/SCVS-2025-TEST001');
    expect(verifyAfterRevoke.status).toBe(200);
    expect(verifyAfterRevoke.body.data.status).toBe('REVOKED');
    expect(verifyAfterRevoke.body.data.certificate.revocationReason).toBe(
      'Grade audit correction required',
    );
  });

  it('rejects non-PDF uploads and invalid files safely', async () => {
    const fakeFile = Buffer.from('not-a-pdf-executable');
    const res = await request(app)
      .post('/api/verify/upload')
      .attach('file', fakeFile, 'malware.exe');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('does not create a certificate record if blockchain issuance fails', async () => {
    jest
      .spyOn(blockchainService, 'issueCertificateRelayed')
      .mockRejectedValueOnce(new Error('Gas estimation failed'));

    const res = await request(app)
      .post('/api/certificates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        studentFullName: 'Rohan Patel',
        studentId: 'STU-2025-077',
        universityName: 'Oxford Demo Tech',
        degreeCourse: 'B.Tech CS',
        department: 'CS',
        graduationYear: 2025,
        certificateTitle: 'Degree',
        issueDate: '2025-06-15',
        certificateId: 'SCVS-2025-FAIL001',
      });

    expect(res.status).toBe(500);
    const saved = await Certificate.findOne({ certificateId: 'SCVS-2025-FAIL001' });
    expect(saved).toBeNull();
  });
});

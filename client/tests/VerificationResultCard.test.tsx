import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { VerificationResultCard } from '../src/components/certificates/VerificationResultCard';
import { VerificationResult } from '../src/types';

describe('VerificationResultCard', () => {
  it('renders VERIFIED credential details cleanly', () => {
    const result: VerificationResult = {
      status: 'VERIFIED',
      verifiedAt: '2025-11-10T10:00:00.000Z',
      method: 'ID',
      message: 'Credential verified against Ethereum.',
      certificate: {
        certificateId: 'SCVS-2025-DEMO1',
        studentFullName: 'Aarav Sharma',
        studentNameRedacted: false,
        universityName: 'Stanford Institute of Technology',
        degreeCourse: 'B.Tech Computer Science',
        department: 'Computer Science',
        graduationYear: 2025,
        issueDate: '2025-06-15T00:00:00.000Z',
        issuerAddress: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
        transactionHash: '0x' + 'a'.repeat(64),
        ipfsCID: 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
        ipfsGatewayUrl:
          'https://gateway.pinata.cloud/ipfs/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
      },
      cryptographicProof: {
        onChainExists: true,
        onChainCertificateHash: '0x' + '1'.repeat(64),
        contractAddress: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
      },
    };

    render(<VerificationResultCard result={result} />);
    expect(screen.getByText(/VERIFIED — Authentic Academic Credential/i)).toBeInTheDocument();
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
    expect(screen.getByText('SCVS-2025-DEMO1')).toBeInTheDocument();
  });

  it('redacts student name when privacy setting is enabled and shows TAMPERED alert', () => {
    const result: VerificationResult = {
      status: 'TAMPERED',
      verifiedAt: '2025-11-10T10:00:00.000Z',
      method: 'PDF_UPLOAD',
      message: 'Hash mismatch detected.',
      certificate: {
        certificateId: 'SCVS-2025-DEMO2',
        studentNameRedacted: true,
        universityName: 'Stanford Institute of Technology',
        issuerAddress: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
        ipfsCID: 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
        ipfsGatewayUrl:
          'https://gateway.pinata.cloud/ipfs/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
      },
      cryptographicProof: {
        onChainExists: true,
        hashMatches: false,
        uploadedDocumentHash: '0x' + '9'.repeat(64),
        onChainCertificateHash: '0x' + '1'.repeat(64),
        contractAddress: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
      },
    };

    render(<VerificationResultCard result={result} />);
    expect(screen.getByText(/TAMPERED — Document Hash Mismatch Detected/i)).toBeInTheDocument();
    expect(screen.getByText(/Protected by Student Privacy Setting/i)).toBeInTheDocument();
  });
});

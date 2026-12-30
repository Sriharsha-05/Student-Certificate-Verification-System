import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '../src/pages/LandingPage';
import { AuthProvider } from '../src/contexts/AuthContext';
import { Web3Provider } from '../src/contexts/Web3Context';
import { ToastProvider } from '../src/contexts/ToastContext';

describe('LandingPage', () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        message: 'ok',
        data: {
          stats: {
            totalCertificates: 42,
            activeCertificates: 40,
            revokedCertificates: 2,
            totalVerifications: 185,
            registeredStudents: 38,
            institutionsCount: 3,
          },
          blockchain: {
            connected: true,
            chainId: 31337,
            blockNumber: 15,
            contractAddress: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
          },
        },
      }),
    }) as unknown as typeof fetch;
  });

  it('renders hero headline, search input, and backend telemetry counts', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <Web3Provider>
              <LandingPage />
            </Web3Provider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Trust Every Credential/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Enter Certificate ID/i)).toBeInTheDocument();
    expect(await screen.findByText('42')).toBeInTheDocument();
    expect(await screen.findByText('185')).toBeInTheDocument();
  });
});

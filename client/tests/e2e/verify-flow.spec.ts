import { test, expect } from '@playwright/test';

test.describe('End-to-End Blockchain Certificate Lifecycle', () => {
  test('verifies invalid ID, issues credential on-chain, verifies it, and revokes it', async ({
    page,
  }) => {
    // 1. Landing Page & Invalid Certificate Verification
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Trust Every Credential/i })).toBeVisible();

    const searchInput = page.getByPlaceholder(/Enter Certificate ID/i);
    await searchInput.fill('SCVS-2025-UNKNOWN99');
    await page.getByRole('button', { name: /Verify Credential/i }).click();

    await expect(page).toHaveURL(/\/verify\/SCVS-2025-UNKNOWN99/);
    await expect(page.getByText(/INVALID — Certificate Not Registered On-Chain/i)).toBeVisible({
      timeout: 15000,
    });

    // 2. Switch across verification tabs
    await page.getByRole('button', { name: /Upload PDF/i }).click();
    await expect(page.getByText(/Drop certificate PDF here/i)).toBeVisible();

    await page.getByRole('button', { name: /Scan QR Code/i }).click();
    await expect(page.getByText(/Upload QR Code Image/i)).toBeVisible();

    // 3. Sign in as Seeded Admin Registrar
    await page.goto('/login');
    await page.getByRole('button', { name: /Admin Demo/i }).click();
    await page
      .locator('form')
      .getByRole('button', { name: /^Sign In$/i })
      .click();
    await expect(page).toHaveURL(/\/admin/, { timeout: 15000 });

    // 4. Issue a real certificate on-chain via Institutional Signer
    await page
      .getByRole('link', { name: /Issue Certificate/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/admin\/issue/);

    const certId = `SCVS-2025-E2E${Date.now().toString().slice(-5)}`;
    await page.getByPlaceholder('Aarav Sharma').fill('Aarav Sharma');
    await page.getByPlaceholder('STU-2025-1042').fill('STU-2025-1042');
    await page.getByPlaceholder('aarav.sharma@student.edu').fill('aarav.sharma@student.edu');
    await page
      .getByPlaceholder('B.Tech in Computer Science & Engineering', { exact: true })
      .fill('B.Tech in Computer Science & Engineering');
    await page.getByPlaceholder('Computer Science', { exact: true }).fill('Computer Science');
    await page.getByPlaceholder('Auto-generated if empty').fill(certId);

    await page.getByRole('button', { name: /Issue & Anchor Certificate/i }).click();
    await expect(page.getByText(/Credential Anchored & Verified/i)).toBeVisible({
      timeout: 20000,
    });

    // 5. Public Verification confirms VERIFIED on-chain
    await page.getByRole('link', { name: /Open Public Verification/i }).click();
    await expect(page).toHaveURL(new RegExp(`/verify/${certId}`));
    await expect(page.getByText(/VERIFIED — Authentic Academic Credential/i)).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText('Aarav Sharma')).toBeVisible();

    // 6. Admin revokes the certificate -> Public verification shows REVOKED
    await page.goto('/admin');
    await expect(page.getByText(certId).first()).toBeVisible({ timeout: 15000 });
    const row = page.locator('tr', { hasText: certId });
    await row.getByRole('button', { name: /Revoke/i }).click();

    await page
      .getByPlaceholder(/Clerical degree title error/i)
      .fill('E2E verification revocation audit test');
    await page.getByRole('button', { name: /Confirm Permanent Revocation/i }).click();
    await expect(row.getByText('REVOKED')).toBeVisible({ timeout: 15000 });

    await page.goto(`/verify/${certId}`);
    await expect(page.getByText(/REVOKED — Credential Officially Withdrawn/i)).toBeVisible({
      timeout: 15000,
    });
  });
});

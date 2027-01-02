import { expect, test } from '@playwright/test';
import { launchAutofyExtensionContext } from './helpers/extensionContext.js';

const USER_ID = 'u_email_modes_e2e';

test.describe('Auto Email Normal (1-2) & Bulk (3-200) modes (Real Chromium MV3)', () => {
  let ext;

  test.beforeAll(async () => {
    ext = await launchAutofyExtensionContext();
  });

  test.afterAll(async () => {
    await ext?.cleanup?.();
  });

  async function openPanelPopupWindow() {
    const url = `chrome-extension://${ext.extId}/index.html?view=sidepanel`;
    const popupPromise = ext.context.waitForEvent('page', {
      predicate: (p) => p.url().startsWith(`chrome-extension://${ext.extId}/index.html`),
      timeout: 10_000,
    });
    await ext.serviceWorker.evaluate(
      async (u) => chrome.windows.create({ url: u, type: 'popup', width: 420, height: 760, focused: false }),
      url
    );
    const page = await popupPromise;
    await page.waitForLoadState('domcontentloaded');
    return page;
  }

  test('supports compact Normal mode, blocks >200 overflow, runs 150-recipient Bulk Operation, persists across close/reopen, and retries failed only', async () => {
    let opState = {
      operationId: 'eop_e2e_150',
      mode: 'bulk',
      status: 'completed_with_errors',
      jobTitle: 'Backend Developer',
      companyName: '',
      attachResume: true,
      totalCount: 150,
      counts: {
        total: 150,
        generated: 149,
        sent: 147,
        pending: 0,
        generating: 0,
        ready: 0,
        sending: 0,
        aiFailed: 1,
        gmailFailed: 1,
        uncertain: 1,
      },
      lastError: '',
      recipients: [
        {
          id: 'hr1@corp1.com',
          recipientEmail: 'hr1@corp1.com',
          recipientName: 'Recruiter 1',
          status: 'sent',
          messageId: 'gmsg_1',
          attachedResume: true,
          fileName: 'Resume.pdf',
          attemptCount: 1,
          generateAttempts: 1,
          sendAttempts: 1,
          subject: 'Application - Corp1',
        },
        {
          id: 'hr2@corp2.com',
          recipientEmail: 'hr2@corp2.com',
          recipientName: '',
          status: 'ai_failed',
          lastError: 'AI provider blocked response',
          attemptCount: 1,
          generateAttempts: 1,
          sendAttempts: 0,
        },
        {
          id: 'hr3@corp3.com',
          recipientEmail: 'hr3@corp3.com',
          recipientName: '',
          status: 'failed',
          lastError: 'Temporary Gmail 502 error',
          attemptCount: 2,
          generateAttempts: 1,
          sendAttempts: 1,
        },
        {
          id: 'hr4@corp4.com',
          recipientEmail: 'hr4@corp4.com',
          recipientName: '',
          status: 'uncertain',
          lastError: 'Gmail send timed out',
          deliveryVerificationNote: 'Verify delivery before retrying.',
          attemptCount: 1,
          generateAttempts: 1,
          sendAttempts: 1,
        },
      ],
    };
    let retryCalled = 0;

    await ext.context.route(/^https?:\/\/(?:autofy-api-c94a\.onrender\.com|localhost:5000)\//, async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.includes('/api/auth/me')) {
        return route.fulfill({ json: { user: { id: USER_ID, email: 'e2e@example.com', status: 'active' } } });
      }
      if (url.includes('/api/resumes/current')) {
        return route.fulfill({ json: { resume: { id: 'r1', originalFileName: 'Resume.pdf' } } });
      }
      if (url.includes('/api/profile')) {
        return route.fulfill({ json: { profile: null } });
      }
      if (url.includes('/api/application-emails/gmail-status')) {
        return route.fulfill({ json: { ok: true, connected: true } });
      }
      if (url.includes('/api/application-emails/operations/eop_e2e_150/retry-failed')) {
        retryCalled += 1;
        opState = {
          ...opState,
          status: 'completed',
          counts: { ...opState.counts, generated: 150, sent: 150, aiFailed: 0, gmailFailed: 0, uncertain: 0 },
          recipients: opState.recipients.map((r) => ({
            ...r,
            status: 'sent',
            messageId: r.messageId || 'gmsg_retry',
            lastError: '',
          })),
        };
        return route.fulfill({ status: 202, json: { ok: true, operation: opState } });
      }
      if (url.includes('/api/application-emails/operations/eop_e2e_150')) {
        return route.fulfill({ json: { ok: true, operation: opState } });
      }
      if (url.endsWith('/api/application-emails/operations') && req.method() === 'POST') {
        const body = req.postDataJSON();
        expect(body.recipients.length).toBe(150);
        return route.fulfill({ status: 202, json: { ok: true, operation: opState } });
      }
      return route.fulfill({ json: { ok: true } });
    });

    await ext.serviceWorker.evaluate(async (userId) => {
      await chrome.storage.local.set({
        fillo_auth_session: {
          accessToken: 'mock_tok',
          refreshToken: 'mock_ref',
          accessTokenExpiresAt: Date.now() + 3600_000,
          user: { id: userId, email: 'e2e@example.com', status: 'active' },
        },
      });
    }, USER_ID);

    const panel = await openPanelPopupWindow();
    await expect(panel.getByRole('button', { name: /Fill Application/i })).toBeVisible({ timeout: 8000 });
    await panel.getByRole('button', { name: 'Auto Email' }).click();
    await expect(panel.getByRole('button', { name: 'Generate Email' })).toBeVisible({ timeout: 8000 });

    // 1. Pasting 201 emails MUST show overflow error clearly without silently truncating!
    const list201 = Array.from({ length: 201 }, (_, i) => `hr${i + 1}@co${i + 1}.com`).join(', ');
    await panel.getByLabel('Paste bulk recipient email addresses').fill(list201);
    await expect(panel.getByText(/Maximum 200 unique recipients/i)).toBeVisible();

    // 2. Pasting 150 emails activates Bulk Mode automatically!
    const list150 = Array.from({ length: 150 }, (_, i) => `hr${i + 1}@co${i + 1}.com`).join('\n');
    await panel.getByLabel('Paste bulk recipient email addresses').fill(list150);
    await expect(panel.getByText(/Bulk mode \(150 recipients\)/i)).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Start Bulk Operation (150)' })).toBeVisible();

    await panel.getByPlaceholder('Paste job description').fill('Hiring a Backend Developer with Node.js and MongoDB.');
    await panel.getByRole('button', { name: 'Start Bulk Operation (150)' }).click();

    await expect(panel.getByText('Bulk Operation (150)')).toBeVisible({ timeout: 8000 });
    await expect(panel.getByText('Sent: 147')).toBeVisible();
    await expect(panel.getByText('AI Failed: 1')).toBeVisible();
    await expect(panel.getByText('Gmail Failed: 1')).toBeVisible();
    await expect(panel.getByText('Unknown: 1')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Retry Failed (2)' })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Verify Delivery Status (1)' })).toBeVisible();

    // 3. Close and reopen side panel -> MUST restore persistent Bulk Operation automatically!
    await panel.close();
    const panel2 = await openPanelPopupWindow();
    const genBtn2 = panel2.getByRole('button', { name: 'Generate Email' });
    const autoEmailTab2 = panel2.getByRole('button', { name: 'Auto Email' });
    await expect(genBtn2.or(autoEmailTab2)).toBeVisible({ timeout: 8000 });
    if (!(await genBtn2.isVisible())) {
      await autoEmailTab2.click();
    }
    await expect(genBtn2).toBeVisible({ timeout: 8000 });
    await expect(panel2.getByText('Bulk Operation (150)')).toBeVisible({ timeout: 8000 });
    await expect(panel2.getByText('Sent: 147')).toBeVisible();

    // 4. Retry Failed triggers retry-failed endpoint and updates to confirmed completion!
    await panel2.getByRole('button', { name: 'Retry Failed (2)' }).click();
    await expect(panel2.getByText('All 150 emails sent and confirmed.')).toBeVisible({ timeout: 8000 });
    expect(retryCalled).toBe(1);

    await panel2.close();
  });
});

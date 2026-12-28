import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { runGeminiAgentDecision } from '../src/services/aiProviderService.js';
import { agentReasonSchema } from '../src/validators/agentValidators.js';

describe('Auto Apply AI reasoning endpoint & safety guardrails', () => {
  it('protects POST /api/agent/reason with 401 authentication', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const res = await fetch(`${base}/api/agent/reason`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ observation: { url: 'https://example.com' } }),
      });
      assert.equal(res.status, 401);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('validates observation payload strictly and rejects unsafe extra keys', () => {
    const ok = agentReasonSchema.safeParse({
      observation: {
        url: 'https://boards.greenhouse.io/acme/jobs/1',
        pageTitle: 'Apply — Software Engineer',
        headings: ['Software Engineer'],
        visibleButtons: ['Next'],
        fieldCount: 5,
        hasApplicationForm: true,
        hasNextControl: true,
      },
    });
    assert.equal(ok.success, true);

    const bad = agentReasonSchema.safeParse({
      observation: { url: 'https://example.com', injected: true },
    });
    assert.equal(bad.success, false);
  });

  it('never returns click_submit even if Gemini attempts to suggest it', async () => {
    const fakeConfig = {
      geminiApiKey: 'test-key-not-real',
      geminiModel: 'gemini-3.5-flash-lite',
      aiRequestTimeoutMs: 5000,
      isProduction: false,
    };

    const res = await runGeminiAgentDecision(
      {
        observation: {
          url: 'https://example.com/apply',
          pageTitle: 'Final Review',
          visibleButtons: ['Submit Application'],
          hasApplicationForm: true,
          hasSubmitControl: true,
        },
        jobContext: { jobTitle: 'Software Engineer', companyName: 'Acme' },
        history: [],
      },
      {
        config: fakeConfig,
        fetchImpl: async () => ({
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        pagePurpose: 'review_page',
                        stageSummary: 'Final step',
                        nextAction: 'click_submit',
                        targetLabel: 'Submit Application',
                        reason: 'Attempted submit',
                        riskFlags: [],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
        }),
      }
    );

    assert.equal(res.decision.nextAction, 'ready_for_review');
  });
});

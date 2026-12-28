import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { AGENT_STAGES } from '../../shared/constants.js';
import { runAutonomousApplication } from '../src/services/agentOrchestrator.js';
import { __resetAgentSessionMemoryForTests } from '../src/services/agentSessionStore.js';
import {
  APPLICATION_STATUS,
  APPLICATION_WORKFLOWS,
  buildApplicationRecord,
  clearApplicationHistory,
  getApplicationHistory,
  saveApplicationRecord,
} from '../src/services/applicationHistory.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

describe('Workflow separation — Fill Application vs Auto Apply', () => {
  beforeEach(async () => {
    __resetAgentSessionMemoryForTests();
    await clearApplicationHistory('user_sep', { workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED });
    await clearApplicationHistory('user_sep', { workflow: APPLICATION_WORKFLOWS.AUTO_APPLY });
  });

  it('stores Fill Application and Auto Apply histories independently without mixing', async () => {
    const fillRec = buildApplicationRecord({
      userId: 'user_sep',
      workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED,
      url: 'https://example.com/jobs/fill-1',
      companyName: 'FillCo',
      jobTitle: 'Backend Developer',
      status: APPLICATION_STATUS.IN_PROGRESS,
    });
    const autoRec = buildApplicationRecord({
      userId: 'user_sep',
      workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
      url: 'https://example.com/jobs/auto-1',
      companyName: 'AutoCo',
      jobTitle: 'Full Stack Developer',
      status: APPLICATION_STATUS.READY_TO_REVIEW,
    });

    await saveApplicationRecord('user_sep', fillRec);
    await saveApplicationRecord('user_sep', autoRec);

    const fillList = await getApplicationHistory('user_sep', {
      workflow: APPLICATION_WORKFLOWS.FILL_ASSISTED,
    });
    const autoList = await getApplicationHistory('user_sep', {
      workflow: APPLICATION_WORKFLOWS.AUTO_APPLY,
    });

    assert.equal(fillList.length, 1);
    assert.equal(fillList[0].companyName, 'FillCo');
    assert.equal(fillList[0].workflow, 'fill_assisted');

    assert.equal(autoList.length, 1);
    assert.equal(autoList[0].companyName, 'AutoCo');
    assert.equal(autoList[0].workflow, 'auto_apply');
  });

  it('records AI reasoning decisions in Auto Apply and pauses safely on login decision', async () => {
    const session = await runAutonomousApplication(
      {
        userId: 'user_sep',
        job: { id: 'j1', title: 'Java Developer', company: 'Acme', url: 'https://example.com/j1' },
      },
      {
        chromeApi: { tabs: { create: async () => ({ id: 99 }) } },
        waitForTabReady: async () => ({ status: 'complete' }),
        sleepFn: async () => {},
        fetchMemories: async () => [],
        saveHistory: async () => {},
        sendTabMessage: async (_tid, msg) => {
          if (msg.type === 'AUTOFY_JOB_EXTRACT_DETAILS') {
            return { ok: true, jobTitle: 'Java Developer', companyName: 'Acme', jobDescription: 'Java role' };
          }
          if (msg.type === 'AUTOFY_AGENT_INSPECT_PAGE') {
            return {
              ok: true,
              url: 'https://example.com/j1',
              hasApplicationForm: false,
              captchaDetected: false,
              loginRequired: false,
              observation: {
                url: 'https://example.com/j1',
                pageTitle: 'Sign in',
                headings: ['Candidate Sign In'],
                visibleButtons: ['Continue'],
              },
            };
          }
          return { ok: false };
        },
        requestDecision: async () => ({
          ok: true,
          data: {
            decision: {
              pagePurpose: 'login_wall',
              nextAction: 'pause_login',
              reason: 'Page asks candidate to sign in before accessing the form.',
            },
          },
        }),
      }
    );

    assert.equal(session.workflow, 'auto_apply');
    assert.equal(session.stage, AGENT_STAGES.WAITING_FOR_LOGIN);
    assert.equal(session.aiDecisions.length, 1);
    assert.equal(session.aiDecisions[0].nextAction, 'pause_login');
    assert.match(session.aiDecisions[0].reason, /sign in/i);
  });

  it('removes manual Open & Refresh detection controls from Home and wires real-time auto-navigation', () => {
    const homeSrc = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/components/home/HomeScreen.jsx'),
      'utf8'
    );
    const fillSrc = fs.readFileSync(
      path.resolve(extensionRoot, 'src/popup/components/fill/FillScreen.jsx'),
      'utf8'
    );
    const appSrc = fs.readFileSync(path.resolve(extensionRoot, 'src/popup/App.jsx'), 'utf8');

    assert.match(homeSrc, /EXTENSION_MESSAGES\.TAB_CONTEXT_CHANGED/);
    assert.match(homeSrc, /EXTENSION_MESSAGES\.DETECTION_UPDATED/);
    assert.match(homeSrc, /onFormDetected\(/);
    assert.doesNotMatch(homeSrc, /aria-label="Rescan active page"/);
    assert.doesNotMatch(homeSrc, /IconRefresh/);
    assert.doesNotMatch(fillSrc, /Scan this page/);
    assert.doesNotMatch(fillSrc, /then rescan this page/);
    assert.match(appSrc, /fillSessionContext/);
    assert.match(appSrc, /dismissedDetectionKey/);
  });
});

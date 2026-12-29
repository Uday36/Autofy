import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  __resetSavedJobsMemoryForTests,
  getHiddenJobKeys,
  getSavedJobs,
  hideJob,
  isJobSaved,
  toggleSavedJob,
} from '../src/services/savedJobsStore.js';
import {
  buildFeedFooterText,
  formatClosingLabel,
  formatPostingAge,
  getCompanyAvatarTheme,
  getFitMeta,
  getSkillFitSentence,
  partitionClosingSoon,
} from '../src/popup/utils/homeFeedHelpers.js';

describe('Home job discovery helpers', () => {
  const fixedNow = Date.parse('2026-12-28T12:00:00Z');

  it('formats posting age cleanly from ISO timestamps', () => {
    assert.equal(formatPostingAge('2026-12-28T06:00:00Z', fixedNow), 'Posted today');
    assert.equal(formatPostingAge('2026-12-27T06:00:00Z', fixedNow), 'Posted 1d ago');
    assert.equal(formatPostingAge('2026-12-25T06:00:00Z', fixedNow), 'Posted 3d ago');
    assert.equal(formatPostingAge('2026-12-14T06:00:00Z', fixedNow), 'Posted 2w ago');
    assert.equal(formatPostingAge('', fixedNow), '');
  });

  it('never fabricates closing dates and only returns Closing soon entries for verified future dates', () => {
    assert.equal(formatClosingLabel(null, fixedNow), null);
    assert.equal(formatClosingLabel('', fixedNow), null);
    assert.equal(formatClosingLabel('2026-12-20T00:00:00Z', fixedNow), null); // past
    assert.equal(formatClosingLabel('2027-03-01T00:00:00Z', fixedNow), null); // >14 days

    const closingSoon = formatClosingLabel('2026-12-31T12:00:00Z', fixedNow);
    assert.equal(closingSoon.daysLeft, 3);
    assert.equal(closingSoon.full, 'closes in 3 days');
    assert.equal(closingSoon.urgent, true);

    const partitioned = partitionClosingSoon(
      [
        { id: 'no-date', closesAt: null },
        { id: 'later', closesAt: '2027-01-03T12:00:00Z' },
        { id: 'sooner', closesAt: '2026-12-29T12:00:00Z' },
      ],
      fixedNow
    );
    assert.deepEqual(
      partitioned.map((entry) => entry.job.id),
      ['sooner', 'later']
    );
  });

  it('computes honest fit labels, skill counts, avatar monogram themes, and real count footers', () => {
    assert.equal(getFitMeta(72).label, 'Strong fit');
    assert.equal(getFitMeta(72).short, 'Strong');
    assert.equal(getFitMeta(35).short, 'Good');
    assert.equal(getFitMeta(10).short, 'Fair');

    assert.equal(
      getSkillFitSentence({ matchedSkills: ['Node.js', 'React'], skillBaseCount: 5 }),
      'You have 2 of 5 skills'
    );
    assert.equal(getSkillFitSentence({ matchedSkills: ['React'] }), '1 matched skill');
    assert.equal(getSkillFitSentence({}), '');

    const av = getCompanyAvatarTheme('Acme Corp');
    assert.equal(av.letter, 'A');
    assert.ok(av.bg && av.text);

    assert.deepEqual(
      buildFeedFooterText({ shownCount: 25, totalFound: 112, totalAvailable: 420 }),
      { primary: "That's your top 25.", secondary: 'All 420 jobs' }
    );
    assert.deepEqual(
      buildFeedFooterText({ shownCount: 12, totalFound: 12, totalAvailable: 12 }),
      { primary: 'Showing all 12 jobs.', secondary: '' }
    );
  });

  it('keeps Home and Auto Apply free of technical source UI and verbose empty states', () => {
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const homeSrc = fs.readFileSync(path.resolve(testDir, '../src/popup/components/home/HomeScreen.jsx'), 'utf8');
    const cardSrc = fs.readFileSync(path.resolve(testDir, '../src/popup/components/home/JobCard.jsx'), 'utf8');
    const applySrc = fs.readFileSync(path.resolve(testDir, '../src/popup/components/apply/AutoApplyScreen.jsx'), 'utf8');

    assert.doesNotMatch(homeSrc, /BrowserDiscoveryCard|Source integration status|sourceRegistry|Needs API key|Rate-limited|Partner API|Blocked \(403\)|>Portals<|>Sources<|No verified closing deadlines|All sources|Amazon Careers|Arbeitnow/);
    assert.doesNotMatch(cardSrc, /job\.source|Recheck/);
    assert.doesNotMatch(applySrc, /getPlatformCompatibilityMatrix|Supported \(generic\)|>Platforms<|job\.source/);
    assert.match(applySrc, /No jobs found yet\./);
    assert.match(applySrc, /No saved jobs yet\./);
    assert.match(applySrc, /No matching jobs found\./);
  });
});

describe('Saved jobs & hidden job store', () => {
  beforeEach(() => {
    __resetSavedJobsMemoryForTests();
  });

  it('saves, toggles off, isolates per user, and hides jobs cleanly', async () => {
    const job = {
      id: 'remotive:42',
      title: 'Full Stack Developer',
      company: 'Acme',
      location: 'Remote',
      url: 'https://example.com/jobs/42',
      source: 'Remotive',
      matchScore: 80,
      matchedSkills: ['React', 'Node.js'],
    };

    const addRes = await toggleSavedJob('user_1', job);
    assert.equal(addRes.saved, true);
    assert.equal(addRes.items.length, 1);
    assert.equal(isJobSaved(addRes.items, job), true);

    // Other user does not see user_1 saved jobs
    const other = await getSavedJobs('user_2');
    assert.equal(other.length, 0);

    // Toggling again removes it
    const rmRes = await toggleSavedJob('user_1', job);
    assert.equal(rmRes.saved, false);
    assert.equal(rmRes.items.length, 0);

    // Hiding stores normalized key per user
    const hidden = await hideJob('user_1', job);
    assert.deepEqual(hidden, ['https://example.com/jobs/42']);
    assert.deepEqual(await getHiddenJobKeys('user_2'), []);
  });
});

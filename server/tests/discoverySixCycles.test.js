import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DAILY_DISCOVERY_CYCLES,
  FOUR_HOURS_MS,
} from '../src/services/discovery/discoveryScheduler.js';
import { DEFAULT_SOURCE_SEEDS } from '../src/services/discovery/sourceRegistryService.js';
import { scoreJobMatch } from '../src/services/jobDiscoveryService.js';

describe('Global Discovery — 6 daily cycles & fair 1-2 skill relevance matching', () => {
  it('configures 6 daily discovery cycles (every 4 hours) across active non-Workday sources', () => {
    assert.equal(DAILY_DISCOVERY_CYCLES, 6);
    assert.equal(FOUR_HOURS_MS, 4 * 60 * 60 * 1000);

    const greenhouse = DEFAULT_SOURCE_SEEDS.find((s) => s.sourceId === 'greenhouse');
    const lever = DEFAULT_SOURCE_SEEDS.find((s) => s.sourceId === 'lever');
    const ashby = DEFAULT_SOURCE_SEEDS.find((s) => s.sourceId === 'ashby');
    assert.equal(greenhouse.refreshIntervalMs, FOUR_HOURS_MS);
    assert.equal(lever.refreshIntervalMs, FOUR_HOURS_MS);
    assert.equal(ashby.refreshIntervalMs, FOUR_HOURS_MS);
  });

  it('includes relevant software roles matching even 1-2 candidate skills while filtering unrelated sales roles', () => {
    const candidate = {
      skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
      roles: ['Software Developer'],
      roleFamilies: new Set(['software_engineering']),
      careerLevel: 'fresher',
      yearsExperience: 0,
      location: { countryCode: 'IN', raw: 'India' },
    };

    const oneSkillJob = scoreJobMatch(
      {
        title: 'Graduate Software Engineer',
        company: 'Global Tech',
        location: 'Remote',
        workMode: 'remote',
        tags: ['React'],
        descriptionExcerpt: 'Must have Kubernetes, Terraform, Go, GraphQL, Kafka, and React.',
      },
      candidate
    );
    assert.equal(oneSkillJob.eligibility.status, 'eligible');
    assert.ok(oneSkillJob.matchScore >= 24, `Expected >= 24 for 1 matched skill, got ${oneSkillJob.matchScore}`);
    assert.ok(oneSkillJob.matchedSkills.includes('React'));

    const twoSkillJob = scoreJobMatch(
      {
        title: 'Junior Engineer',
        company: 'Startup Inc',
        location: 'Remote - Worldwide',
        workMode: 'remote',
        tags: ['JavaScript', 'Node.js'],
        descriptionExcerpt: 'Optional: AWS, Rust, Redis. Build APIs with JavaScript and Node.js.',
      },
      candidate
    );
    assert.ok(twoSkillJob.matchScore >= 32, `Expected >= 32 for 2 matched skills, got ${twoSkillJob.matchScore}`);

    const unrelatedSales = scoreJobMatch(
      {
        title: 'Sales Executive',
        company: 'Sales Co',
        location: 'India',
        tags: ['Cold Calling'],
        descriptionExcerpt: 'B2B field sales representative managing revenue targets.',
      },
      candidate
    );
    assert.equal(unrelatedSales.eligibility.status, 'not_eligible');
    assert.ok(unrelatedSales.matchScore <= 25);
  });
});

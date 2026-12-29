import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { describe, it } from 'node:test';
import {
  analyzeQuestionSemantics,
  areQuestionSemanticsCompatible,
  findSemanticMemoryMatches,
} from '../../shared/answerSemantics.js';
import { ANSWER_MEMORY_CATEGORIES, ANSWER_SOURCES } from '../../shared/constants.js';
import { findRelevantMemoryEntries } from '../src/services/applicationAnswerGuardService.js';
import { createAnswerMemory, updateAnswerMemory } from '../src/services/applicationAnswerService.js';

function withConnectedDb(fn) {
  return async () => {
    const prev = mongoose.connection.readyState;
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    try {
      await fn();
    } finally {
      Object.defineProperty(mongoose.connection, 'readyState', { value: prev, configurable: true });
    }
  };
}

describe('Shared semantic Answer Memory matching & context separation', () => {
  it('matches equivalent work authorization phrasing ONLY for the same country', () => {
    const memories = [
      {
        id: 'm_in',
        questionText: 'Are you legally authorized to work in India?',
        answerText: 'Yes',
      },
    ];

    const sameCountry = findSemanticMemoryMatches(
      'Do you have valid work authorization for India?',
      memories
    );
    assert.equal(sameCountry.length, 1);
    assert.equal(sameCountry[0].entry.answerText, 'Yes');

    const diffCountry = findSemanticMemoryMatches(
      'Are you legally authorized to work in the United States?',
      memories
    );
    assert.equal(diffCountry.length, 0);
  });

  it('never confuses work authorization with visa sponsorship', () => {
    const auth = analyzeQuestionSemantics('Are you currently authorized to work in India?');
    const sponsor = analyzeQuestionSemantics('Do you require visa sponsorship in India?');
    assert.equal(auth.normalizedTopic, 'work_authorization');
    assert.equal(sponsor.normalizedTopic, 'visa_sponsorship');
    assert.equal(areQuestionSemanticsCompatible(auth, sponsor), false);
  });

  it('never confuses expected salary vs current salary or current vs previous company', () => {
    const expected = analyzeQuestionSemantics('What is your expected salary?');
    const current = analyzeQuestionSemantics('What is your current salary?');
    assert.equal(expected.normalizedTopic, 'expected_salary');
    assert.equal(current.normalizedTopic, 'current_salary');
    assert.equal(areQuestionSemanticsCompatible(expected, current), false);

    const curCo = analyzeQuestionSemantics('Current company name');
    const prevCo = analyzeQuestionSemantics('Previous company name');
    assert.equal(curCo.normalizedTopic, 'current_company');
    assert.equal(prevCo.normalizedTopic, 'previous_company');
    assert.equal(areQuestionSemanticsCompatible(curCo, prevCo), false);
  });

  it('separates Java vs JavaScript and total vs tech-specific years of experience', () => {
    const java = analyzeQuestionSemantics('Years of experience in Java');
    const js = analyzeQuestionSemantics('Years of experience in JavaScript');
    const total = analyzeQuestionSemantics('Total years of experience');

    assert.equal(java.contextKey, 'tech:java');
    assert.equal(js.contextKey, 'tech:javascript');
    assert.equal(total.contextKey, 'exp:total');
    assert.equal(areQuestionSemanticsCompatible(java, js), false);
    assert.equal(areQuestionSemanticsCompatible(java, total), false);
    assert.equal(areQuestionSemanticsCompatible(js, total), false);

    const mems = [
      { id: '1', questionText: 'Years of experience in JavaScript', answerText: '3' },
    ];
    assert.equal(findSemanticMemoryMatches('Years of experience in Java', mems).length, 0);
    assert.equal(findSemanticMemoryMatches('Total years of experience', mems).length, 0);
    assert.equal(findSemanticMemoryMatches('How many years of experience with JavaScript?', mems).length, 1);
  });

  it('does not treat English preposition "in" as country India', () => {
    const sem = analyzeQuestionSemantics('Describe your experience in building APIs');
    assert.equal(sem.country, '');
    assert.equal(sem.normalizedTopic, 'relevant_experience');
  });

  it('persists semantic metadata in AnswerMemory and updates it on edits', withConnectedDb(async () => {
    let savedDoc = null;
    const MemoryModel = {
      async create(doc) {
        savedDoc = {
          _id: '507f1f77bcf86cd799439055',
          ...doc,
          usageCount: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        return savedDoc;
      },
      async findOne(filter) {
        if (!savedDoc || savedDoc._id !== filter._id || savedDoc.userId !== filter.userId) return null;
        return {
          ...savedDoc,
          async save() {
            Object.assign(savedDoc, this);
          },
        };
      },
    };

    const created = await createAnswerMemory(
      {
        userId: 'u1',
        questionText: 'Describe your JavaScript projects',
        answerText: 'Built REST APIs and React dashboards.',
        source: ANSWER_SOURCES.USER_CUSTOM,
        jobContextHint: 'Frontend @ Acme',
      },
      { MemoryModel }
    );

    assert.equal(created.category, ANSWER_MEMORY_CATEGORIES.EXPERIENCE);
    assert.equal(created.contextKey, 'tech:javascript');
    assert.equal(created.verificationStatus, 'user_confirmed');

    const updated = await updateAnswerMemory(
      {
        userId: 'u1',
        id: created.id,
        patch: {
          questionText: 'Describe your Java projects',
          answerText: 'Built Spring Boot microservices.',
        },
      },
      { MemoryModel }
    );

    assert.equal(updated.contextKey, 'tech:java');
    assert.equal(updated.verificationStatus, 'edited');
    assert.equal(updated.source, ANSWER_SOURCES.USER_EDITED);

    // Backend retrieval helper keeps Java vs JavaScript strictly separated.
    const hits = findRelevantMemoryEntries('Describe your JavaScript projects', [savedDoc]);
    assert.equal(hits.length, 0);
  }));
});

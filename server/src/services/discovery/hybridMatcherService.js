import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { UserJobMatch } from '../../models/UserJobMatch.js';
import { runGeminiJobMatchEvaluation } from '../aiProviderService.js';

export const HYBRID_MATCH_ALGORITHM_VERSION = 'hybrid-v1';

/**
 * Controlled semantic equivalence groups so deterministic/semantic matching recognizes
 * genuine closely-related skills without ever inventing or claiming unverified skills.
 */
const SKILL_EQUIVALENCE_GROUPS = Object.freeze([
  ['javascript', 'js', 'ecmascript', 'es6'],
  ['typescript', 'ts'],
  ['node.js', 'nodejs', 'node'],
  ['express.js', 'expressjs', 'express'],
  ['react', 'reactjs', 'react.js'],
  ['next.js', 'nextjs'],
  ['vue.js', 'vuejs', 'vue'],
  ['postgres', 'postgresql'],
  ['mongodb', 'mongo'],
  ['rest', 'rest api', 'restful', 'restful api'],
  ['golang', 'go'],
  ['k8s', 'kubernetes'],
  ['aws', 'amazon web services'],
  ['gcp', 'google cloud', 'google cloud platform'],
  ['ci/cd', 'cicd', 'github actions'],
  ['html', 'html5'],
  ['css', 'css3'],
  ['sql', 'mysql', 'postgresql', 'sqlite'],
  ['machine learning', 'ml'],
  ['natural language processing', 'nlp'],
]);

const SKILL_TO_GROUPS = new Map();
for (let i = 0; i < SKILL_EQUIVALENCE_GROUPS.length; i += 1) {
  for (const alias of SKILL_EQUIVALENCE_GROUPS[i]) {
    if (!SKILL_TO_GROUPS.has(alias)) {
      SKILL_TO_GROUPS.set(alias, []);
    }
    SKILL_TO_GROUPS.get(alias).push(i);
  }
}

export function computeProfileVersion(candidate = {}) {
  const payload = JSON.stringify({
    skills: Array.isArray(candidate.skills) ? [...candidate.skills].sort() : [],
    roles: Array.isArray(candidate.roles) ? [...candidate.roles].sort() : [],
    careerLevel: candidate.careerLevel || '',
    estimatedYears: candidate.estimatedYears ?? null,
    preferredLocations: Array.isArray(candidate.preferredLocations)
      ? [...candidate.preferredLocations].sort()
      : [],
  });
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

export function computeJobVersion(job = {}) {
  const payload = `${job.descriptionHash || ''}:${job.descriptionVersion || 1}:${job.title || ''}:${job.experienceLevel || ''}`;
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

function normalizeSkillToken(skill = '') {
  return String(skill || '').toLowerCase().trim();
}

export function evaluateSemanticSkillOverlap(candidateSkills = [], jobSkills = []) {
  const candNorm = candidateSkills.map(normalizeSkillToken).filter(Boolean);
  const candSet = new Set(candNorm);
  const candGroups = new Set();
  for (const c of candNorm) {
    const groups = SKILL_TO_GROUPS.get(c);
    if (groups) {
      for (const g of groups) candGroups.add(g);
    }
  }

  const matched = [];
  const missing = [];
  const semanticMatches = [];
  const seenJob = new Set();

  for (const rawSkill of Array.isArray(jobSkills) ? jobSkills : []) {
    const clean = String(rawSkill || '').trim();
    const norm = normalizeSkillToken(clean);
    if (!norm || seenJob.has(norm)) continue;
    seenJob.add(norm);

    if (candSet.has(norm)) {
      matched.push(clean);
      continue;
    }

    const groups = SKILL_TO_GROUPS.get(norm);
    if (groups && groups.some((g) => candGroups.has(g))) {
      matched.push(clean);
      semanticMatches.push(clean);
      continue;
    }

    missing.push(clean);
  }

  return {
    matchingSkills: matched.slice(0, 10),
    missingSkills: missing.slice(0, 8),
    semanticMatches: semanticMatches.slice(0, 6),
  };
}

function deriveLocationCompatibility(job = {}, candidate = {}) {
  if (job.workMode === 'remote' || job.locationInfo?.remote) return 'remote';
  const jobLoc = String(job.location || '').toLowerCase();
  const prefs = Array.isArray(candidate.preferredLocations) ? candidate.preferredLocations : [];
  if (prefs.some((p) => jobLoc.includes(String(p).toLowerCase()))) return 'match';
  if (job.isIndia) return 'match';
  if (!jobLoc || jobLoc === 'unspecified') return 'unknown';
  return 'relocation_possible';
}

function buildDeterministicExplanation({ matchingSkills, missingSkills, semanticMatches, eligibility }) {
  const parts = [];
  if (matchingSkills.length > 0) {
    parts.push(`Matches ${matchingSkills.slice(0, 3).join(', ')}`);
  }
  if (semanticMatches.length > 0) {
    parts.push(`equivalent skill overlap (${semanticMatches.slice(0, 2).join(', ')})`);
  }
  if (missingSkills.length > 0 && matchingSkills.length > 0) {
    parts.push(`missing ${missingSkills.slice(0, 2).join(', ')}`);
  }
  if (eligibility?.experienceFit === 'strong') {
    parts.push('strong experience fit');
  } else if (eligibility?.experienceFit === 'stretch') {
    parts.push('stretch role');
  }
  return parts.join(' · ').slice(0, 260);
}

function shouldUseGeminiForJob({ score, job }) {
  const hasRichDescription = String(job.description || job.descriptionExcerpt || '').length >= 160;
  // Selective Gemini invocation ONLY for borderline / ambiguous candidates with substantive JDs.
  return hasRichDescription && score >= 35 && score <= 68;
}

/**
 * 3-Stage Hybrid Resume-Based Job Matcher:
 *   Stage 1: Deterministic eligibility & scoring (already computed by caller).
 *   Stage 2: Semantic skill equivalence matching (zero hallucinated skills).
 *   Stage 3: Selective Gemini evaluation for borderline/ambiguous JDs when enabled.
 * Results are cached in UserJobMatch keyed by (userId, jobId, profileVersion, jobVersion, algorithmVersion).
 */
export async function matchJobsHybrid(
  {
    userId,
    candidate,
    scoredJobs = [],
    enableGemini = false,
    maxGeminiCalls = 3,
  },
  {
    MatchModel = UserJobMatch,
    geminiEvalFn = runGeminiJobMatchEvaluation,
  } = {}
) {
  const profileVersion = computeProfileVersion(candidate);
  const isDefaultRealModel = MatchModel === UserJobMatch;
  const hasActiveNativeConnection = isDefaultRealModel ? Boolean(mongoose.connection.db) : true;
  const canUseDb = Boolean(
    userId &&
      mongoose.connection.readyState === 1 &&
      hasActiveNativeConnection &&
      typeof MatchModel?.find === 'function'
  );
  const jobIds = scoredJobs.map((j) => j.id).filter(Boolean);

  const cacheByJobId = new Map();
  if (canUseDb && jobIds.length > 0) {
    try {
      const cachedDocs = await MatchModel.find({
        userId,
        jobId: { $in: jobIds },
        algorithmVersion: HYBRID_MATCH_ALGORITHM_VERSION,
        profileVersion,
      }).lean();
      for (const doc of cachedDocs) {
        cacheByJobId.set(doc.jobId, doc);
      }
    } catch {
      // Cache read failure must never break job discovery.
    }
  }

  let geminiCallsUsed = 0;
  const enriched = [];
  const toPersist = [];

  for (const job of scoredJobs) {
    const jobVersion = computeJobVersion(job);
    const cached = cacheByJobId.get(job.id);
    if (cached && cached.jobVersion === jobVersion) {
      enriched.push({
        ...job,
        matchScore: cached.matchScore,
        matchedSkills: cached.matchingSkills?.length ? cached.matchingSkills : job.matchedSkills,
        missingSkills: cached.missingSkills || [],
        matchExplanation: cached.explanation || job.matchReason || '',
        experienceCompatibility: cached.experienceCompatibility || job.eligibility?.experienceFit || 'unknown',
        locationCompatibility: cached.locationCompatibility || deriveLocationCompatibility(job, candidate),
        usedGeminiMatch: Boolean(cached.usedGemini),
        matchCacheHit: true,
      });
      continue;
    }

    // Stage 2: semantic skill overlap
    const jobSkills = Array.isArray(job.tags) ? job.tags : [];
    const overlap = evaluateSemanticSkillOverlap(candidate?.skills || [], jobSkills);
    let finalScore = Number(job.matchScore) || 0;
    let matchingSkills = Array.from(
      new Set([...(job.matchedSkills || []), ...overlap.matchingSkills])
    ).slice(0, 10);
    let missingSkills = overlap.missingSkills;
    let explanation = buildDeterministicExplanation({
      matchingSkills,
      missingSkills,
      semanticMatches: overlap.semanticMatches,
      eligibility: job.eligibility,
    }) || job.matchReason || '';
    let experienceCompatibility = job.eligibility?.experienceFit || 'unknown';
    let locationCompatibility = deriveLocationCompatibility(job, candidate);
    let usedGemini = false;

    // Small honest boost for verified semantic equivalence without inflating scores artificially.
    if (overlap.semanticMatches.length > 0 && finalScore > 0) {
      finalScore = Math.min(100, finalScore + Math.min(6, overlap.semanticMatches.length * 3));
    }

    // Stage 3: selective Gemini reasoning only for borderline JDs within strict budget.
    if (enableGemini && geminiCallsUsed < maxGeminiCalls && shouldUseGeminiForJob({ score: finalScore, job })) {
      geminiCallsUsed += 1;
      try {
        const aiOut = await geminiEvalFn({
          candidate: {
            skills: (candidate?.skills || []).slice(0, 20),
            roles: (candidate?.roles || []).slice(0, 6),
            careerLevel: candidate?.careerLevel || 'unknown',
            estimatedYears: candidate?.estimatedYears ?? null,
          },
          job: {
            title: job.title,
            company: job.company,
            location: job.location,
            description: String(job.description || job.descriptionExcerpt || '').slice(0, 2500),
            skills: jobSkills.slice(0, 15),
          },
        });
        if (aiOut?.evaluation) {
          const ev = aiOut.evaluation;
          // Bound Gemini delta to avoid wild swings vs deterministic evidence.
          const clamped = Math.max(0, Math.min(100, Math.round(ev.matchScore)));
          finalScore = Math.round(finalScore * 0.55 + clamped * 0.45);
          // Only accept matching skills that exist verbatim in candidate profile or job skills.
          const candLower = new Set((candidate?.skills || []).map(normalizeSkillToken));
          const safeMatching = (ev.matchingSkills || []).filter((s) => candLower.has(normalizeSkillToken(s)));
          if (safeMatching.length > 0) {
            matchingSkills = Array.from(new Set([...matchingSkills, ...safeMatching])).slice(0, 10);
          }
          if (Array.isArray(ev.missingSkills) && ev.missingSkills.length > 0) {
            missingSkills = ev.missingSkills.slice(0, 8);
          }
          if (ev.explanation) {
            explanation = String(ev.explanation).slice(0, 260);
          }
          if (ev.experienceCompatibility) {
            experienceCompatibility = ev.experienceCompatibility;
          }
          usedGemini = true;
        }
      } catch {
        // Gemini failure gracefully keeps deterministic + semantic score intact.
      }
    }

    enriched.push({
      ...job,
      matchScore: finalScore,
      matchedSkills: matchingSkills,
      missingSkills,
      matchExplanation: explanation,
      experienceCompatibility,
      locationCompatibility,
      usedGeminiMatch: usedGemini,
      matchCacheHit: false,
    });

    if (canUseDb && job.id) {
      toPersist.push({
        updateOne: {
          filter: {
            userId,
            jobId: job.id,
            algorithmVersion: HYBRID_MATCH_ALGORITHM_VERSION,
          },
          update: {
            $set: {
              matchScore: finalScore,
              matchingSkills,
              missingSkills,
              experienceCompatibility,
              locationCompatibility,
              explanation,
              usedGemini,
              profileVersion,
              jobVersion,
              matchedAt: new Date(),
            },
          },
          upsert: true,
        },
      });
    }
  }

  if (canUseDb && toPersist.length > 0 && typeof MatchModel?.bulkWrite === 'function') {
    try {
      await MatchModel.bulkWrite(toPersist.slice(0, 200), { ordered: false });
    } catch {
      // Non-fatal cache write failure.
    }
  }

  return {
    jobs: enriched,
    profileVersion,
    algorithmVersion: HYBRID_MATCH_ALGORITHM_VERSION,
    geminiCallsUsed,
  };
}

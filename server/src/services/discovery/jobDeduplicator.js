const STOP_TOKENS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'our', 'will', 'are', 'have',
  'your', 'you', 'about', 'team', 'role', 'work', 'job', 'experience', 'skills',
]);

function normalizeText(value = '') {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenize(text = '') {
  const words = normalizeText(text).split(/\s+/).filter((w) => w.length >= 3 && !STOP_TOKENS.has(w));
  return new Set(words);
}

export function computeTokenJaccard(a = '', b = '') {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersect = 0;
  for (const token of setA) {
    if (setB.has(token)) intersect += 1;
  }
  return intersect / (setA.size + setB.size - intersect);
}

function locationsAreCompatible(locA = '', locB = '', infoA = null, infoB = null) {
  const normA = normalizeText(locA);
  const normB = normalizeText(locB);
  if (!normA || !normB || normA === 'unspecified' || normB === 'unspecified') {
    return true;
  }
  if (normA === normB) return true;
  if (infoA?.remote && infoB?.remote) {
    if (!infoA.country || !infoB.country || infoA.country === infoB.country) return true;
  }
  if (infoA?.city && infoB?.city && infoA.city.toLowerCase() === infoB.city.toLowerCase()) {
    return true;
  }
  // Distinct non-empty cities mean separate openings — never falsely merge them!
  if (infoA?.city && infoB?.city && infoA.city.toLowerCase() !== infoB.city.toLowerCase()) {
    return false;
  }
  return false;
}

/**
 * Determines with high confidence whether two normalized job records represent the
 * exact same opening. Conservative by design to avoid merging distinct openings.
 */
export function areJobsDuplicates(existing, incoming) {
  if (!existing || !incoming) return { duplicate: false, reason: '' };

  // 1. Exact same source + external ID.
  if (existing.sourceId === incoming.sourceId && existing.externalId === incoming.externalId) {
    return { duplicate: true, reason: 'external_id' };
  }

  // 2. Exact same canonical application URL (ignoring UTM/tracking parameters).
  if (
    existing.canonicalApplyUrl &&
    incoming.canonicalApplyUrl &&
    existing.canonicalApplyUrl === incoming.canonicalApplyUrl
  ) {
    return { duplicate: true, reason: 'canonical_url' };
  }

  const sameCompany =
    normalizeText(existing.company) &&
    normalizeText(existing.company) === normalizeText(incoming.company);
  if (!sameCompany) {
    return { duplicate: false, reason: '' };
  }

  const sameTitle =
    normalizeText(existing.title) &&
    normalizeText(existing.title) === normalizeText(incoming.title);
  if (!sameTitle) {
    return { duplicate: false, reason: '' };
  }

  // 3. Same company + same title + same non-empty full description hash + compatible location.
  const locOk = locationsAreCompatible(
    existing.location,
    incoming.location,
    existing.locationInfo,
    incoming.locationInfo
  );
  if (!locOk) {
    return { duplicate: false, reason: '' };
  }

  const hasRealDesc =
    String(existing.description || existing.descriptionExcerpt || '').length >= 80 &&
    String(incoming.description || incoming.descriptionExcerpt || '').length >= 80;

  if (
    hasRealDesc &&
    existing.descriptionHash &&
    incoming.descriptionHash &&
    existing.descriptionHash === incoming.descriptionHash
  ) {
    return { duplicate: true, reason: 'description_hash' };
  }

  // 4. Same company + same title + compatible location + high description similarity.
  if (hasRealDesc) {
    const sim = computeTokenJaccard(
      existing.description || existing.descriptionExcerpt,
      incoming.description || incoming.descriptionExcerpt
    );
    if (sim >= 0.8) {
      return { duplicate: true, reason: 'description_similarity' };
    }
  }

  // 5. Same company + same title + exact non-empty city/location (aggregator + ATS mirror).
  const normLocA = normalizeText(existing.location);
  const normLocB = normalizeText(incoming.location);
  if (
    normLocA &&
    normLocB &&
    normLocA !== 'unspecified' &&
    normLocA === normLocB &&
    existing.sourceId !== incoming.sourceId
  ) {
    return { duplicate: true, reason: 'company_title_location_cross_source' };
  }

  return { duplicate: false, reason: '' };
}

/**
 * Merges two confirmed duplicate job records into one canonical record,
 * preferring official ATS apply URLs and the richest available description
 * while preserving every source reference.
 */
export function mergeDuplicateJobRecords(existing, incoming, now = new Date()) {
  const preferIncomingUrl = Boolean(!existing.isOfficialAts && incoming.isOfficialAts);
  const existingDesc = String(existing.description || '');
  const incomingDesc = String(incoming.description || '');
  const useIncomingDesc = incomingDesc.length > existingDesc.length;

  const sourceMap = new Map();
  for (const ref of [
    ...(Array.isArray(existing.sources) ? existing.sources : []),
    ...(Array.isArray(incoming.sources) ? incoming.sources : []),
  ]) {
    if (!ref?.sourceId || !ref?.externalJobId) continue;
    const key = `${ref.sourceId}:${ref.externalJobId}`;
    sourceMap.set(key, {
      sourceId: ref.sourceId,
      externalJobId: ref.externalJobId,
      sourceUrl: ref.sourceUrl || '',
      lastSeenAt: ref.lastSeenAt || now,
    });
  }

  const skillSet = new Set();
  const skills = [];
  for (const s of [...(existing.skills || []), ...(incoming.skills || [])]) {
    const clean = String(s || '').trim();
    const key = clean.toLowerCase();
    if (clean && !skillSet.has(key)) {
      skillSet.add(key);
      skills.push(clean);
    }
  }

  const descChanged =
    useIncomingDesc &&
    existing.descriptionHash &&
    incoming.descriptionHash &&
    existing.descriptionHash !== incoming.descriptionHash;

  return {
    ...existing,
    applyUrl: preferIncomingUrl ? incoming.applyUrl : existing.applyUrl,
    canonicalApplyUrl: preferIncomingUrl ? incoming.canonicalApplyUrl : existing.canonicalApplyUrl,
    sourceUrl: preferIncomingUrl ? incoming.sourceUrl : existing.sourceUrl,
    sourceId: preferIncomingUrl ? incoming.sourceId : existing.sourceId,
    sourceName: preferIncomingUrl ? incoming.sourceName : existing.sourceName,
    isOfficialAts: Boolean(existing.isOfficialAts || incoming.isOfficialAts),
    companyLogo: existing.companyLogo || incoming.companyLogo || '',
    salary: existing.salary || incoming.salary || '',
    description: useIncomingDesc ? incomingDesc : existingDesc,
    descriptionExcerpt: useIncomingDesc
      ? incoming.descriptionExcerpt || existing.descriptionExcerpt
      : existing.descriptionExcerpt || incoming.descriptionExcerpt,
    descriptionHash: useIncomingDesc ? incoming.descriptionHash : existing.descriptionHash,
    descriptionVersion: (Number(existing.descriptionVersion) || 1) + (descChanged ? 1 : 0),
    skills: skills.slice(0, 18),
    sources: Array.from(sourceMap.values()).slice(0, 20),
    postedAt: existing.postedAt || incoming.postedAt || null,
    closesAt: existing.closesAt || incoming.closesAt || null,
    lastSeenAt: now,
    lastVerifiedAt: now,
    freshnessStatus: 'ACTIVE',
    status: 'active',
  };
}

/**
 * Deduplicates a batch of normalized jobs in memory, returning canonical records
 * and exact merge counts.
 */
export function deduplicateJobBatch(normalizedJobs = [], now = new Date()) {
  const canonical = [];
  const byUrl = new Map();
  const byKey = new Map();
  let mergedDuplicates = 0;

  for (const job of Array.isArray(normalizedJobs) ? normalizedJobs : []) {
    if (!job) continue;

    let matchIdx = -1;
    if (job.canonicalApplyUrl && byUrl.has(job.canonicalApplyUrl)) {
      matchIdx = byUrl.get(job.canonicalApplyUrl);
    } else if (job.dedupeKey && byKey.has(job.dedupeKey)) {
      for (const candidateIdx of byKey.get(job.dedupeKey)) {
        if (areJobsDuplicates(canonical[candidateIdx], job).duplicate) {
          matchIdx = candidateIdx;
          break;
        }
      }
    }

    if (matchIdx >= 0) {
      canonical[matchIdx] = mergeDuplicateJobRecords(canonical[matchIdx], job, now);
      mergedDuplicates += 1;
      continue;
    }

    const idx = canonical.length;
    canonical.push(job);
    if (job.canonicalApplyUrl) byUrl.set(job.canonicalApplyUrl, idx);
    if (job.dedupeKey) {
      if (!byKey.has(job.dedupeKey)) byKey.set(job.dedupeKey, []);
      byKey.get(job.dedupeKey).push(idx);
    }
  }

  return { jobs: canonical, mergedDuplicates };
}

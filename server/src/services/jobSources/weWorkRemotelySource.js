import {
  buildDedupeKey,
  FETCH_TIMEOUT_MS,
  inferExperienceLevel,
  inferJobType,
  inferWorkMode,
  parseValidDate,
  sanitizeHttpUrl,
  stripHtml,
} from './sourceHelpers.js';

function readTag(xml, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = re.exec(xml);
  if (!m) return '';
  return m[1]
    .replace(/^<!\[CDATA\[/, '')
    .replace(/\]\]>$/, '')
    .trim();
}

/**
 * We Work Remotely public RSS feed adapter (zero extra XML dependencies).
 * Verified HTTP 200 RSS XML.
 */
export const weWorkRemotelySource = {
  id: 'weworkremotely',
  name: 'We Work Remotely',
  category: 'rss_feed',
  isOfficialAts: false,
  integrationStatus: 'integrated',
  note: 'Public We Work Remotely programming RSS feed.',
  async fetch({ fetchImpl = globalThis.fetch } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetchImpl('https://weworkremotely.com/categories/remote-programming-jobs.rss', {
        method: 'GET',
        headers: {
          Accept: 'application/rss+xml, application/xml, text/xml',
          'User-Agent': 'AutofyJobDiscovery/1.0',
        },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const xml = await res.text();
      const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
      const jobs = blocks
        .map((block) => {
          const rawTitle = stripHtml(readTag(block, 'title'));
          const applyUrl = sanitizeHttpUrl(readTag(block, 'link'));
          if (!rawTitle || !applyUrl) return null;

          const colonIdx = rawTitle.indexOf(':');
          const company = colonIdx > 0 ? rawTitle.slice(0, colonIdx).trim() : 'Remote Company';
          const title = colonIdx > 0 ? rawTitle.slice(colonIdx + 1).trim() : rawTitle;
          const location = stripHtml(readTag(block, 'region')) || 'Remote';
          const category = stripHtml(readTag(block, 'category'));
          const excerpt = stripHtml(readTag(block, 'description')).slice(0, 320);
          const logoMatch = /<media:content[^>]+url="([^"]+)"/i.exec(block);
          const companyLogo = logoMatch ? sanitizeHttpUrl(logoMatch[1]) : '';
          const jobType = inferJobType({ title });

          return {
            externalId: applyUrl,
            id: `weworkremotely:${applyUrl}`,
            dedupeKey: buildDedupeKey(company, title),
            title,
            company,
            companyLogo,
            location,
            workMode: inferWorkMode({ location, title, remote: true }),
            jobType,
            experienceLevel: inferExperienceLevel({ title, jobType, description: excerpt }),
            salary: '',
            postedAt: parseValidDate(readTag(block, 'pubDate')),
            closesAt: null,
            url: applyUrl,
            applyUrl,
            sourceUrl: applyUrl,
            sourceId: 'weworkremotely',
            source: 'We Work Remotely',
            sourceName: 'We Work Remotely',
            isOfficialAts: false,
            tags: category ? [category] : [],
            skills: category ? [category] : [],
            descriptionExcerpt: excerpt,
          };
        })
        .filter(Boolean);

      return { jobs, totalAvailable: jobs.length, completeSnapshot: true };
    } finally {
      clearTimeout(timer);
    }
  },
};

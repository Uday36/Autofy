import mongoose from 'mongoose';
import { Company } from '../../models/Company.js';

/**
 * Loads enabled, verified companies registered for a reusable ATS provider.
 * Always falls back cleanly to the provided static verified list if MongoDB is
 * disconnected or no companies have been registered yet for that ATS provider.
 */
export async function getRegisteredCompaniesForAts(
  atsProvider,
  fallbackList = [],
  { CompanyModel = Company } = {}
) {
  const provider = String(atsProvider || '').toLowerCase().trim();
  const baseFallback = Array.isArray(fallbackList) ? [...fallbackList] : [];

  const hasNativeConn = CompanyModel === Company ? Boolean(mongoose.connection.db) : true;
  if (!provider || mongoose.connection.readyState !== 1 || !hasNativeConn || typeof CompanyModel?.find !== 'function') {
    return baseFallback;
  }

  try {
    const docs = await CompanyModel.find({
      atsProvider: provider,
      enabled: true,
      registrationStatus: 'VERIFIED',
      atsBoardId: { $type: 'string', $gt: '' },
    })
      .select('companyId name atsBoardId atsHost atsSite country')
      .lean();

    if (!Array.isArray(docs) || docs.length === 0) {
      return baseFallback;
    }

    const byKey = new Map();
    for (const item of baseFallback) {
      const slug = String(item.slug || item.atsBoardId || '').trim().toLowerCase();
      if (slug) byKey.set(slug, item);
    }

    for (const doc of docs) {
      const slug = String(doc.atsBoardId || '').trim();
      if (!slug) continue;
      const key = slug.toLowerCase();
      if (byKey.has(key)) continue;

      if (provider === 'workday') {
        if (!doc.atsHost || !doc.atsSite) continue;
        byKey.set(key, {
          slug,
          atsBoardId: slug,
          name: doc.name,
          host: doc.atsHost,
          site: doc.atsSite,
          searchText: doc.country && doc.country !== 'GLOBAL' ? doc.country : '',
          companyId: doc.companyId,
        });
      } else {
        byKey.set(key, {
          slug,
          atsBoardId: slug,
          name: doc.name,
          companyId: doc.companyId,
        });
      }
    }

    return Array.from(byKey.values());
  } catch {
    return baseFallback;
  }
}

import mongoose from 'mongoose';

export const ATS_PROVIDERS = Object.freeze([
  'greenhouse',
  'lever',
  'ashby',
  'workday',
  'smartrecruiters',
  'workable',
  'icims',
  'custom',
  'unknown',
]);

export const COMPANY_STATUSES = Object.freeze([
  'VERIFIED',
  'PENDING',
  'UNSUPPORTED',
  'INACCESSIBLE',
]);

const companySchema = new mongoose.Schema(
  {
    companyId: { type: String, required: true, trim: true, maxlength: 140 },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    normalizedName: { type: String, required: true, trim: true, maxlength: 180, index: true },
    domain: { type: String, trim: true, lowercase: true, default: '', maxlength: 200 },
    websiteUrl: { type: String, trim: true, default: '', maxlength: 500 },
    careerPageUrl: { type: String, trim: true, default: '', maxlength: 800 },
    atsProvider: { type: String, enum: ATS_PROVIDERS, default: 'unknown', index: true },
    atsBoardId: { type: String, trim: true, default: '', maxlength: 200 },
    atsHost: { type: String, trim: true, default: '', maxlength: 240 },
    atsSite: { type: String, trim: true, default: '', maxlength: 180 },
    country: { type: String, trim: true, default: 'GLOBAL', maxlength: 80 },
    industry: { type: String, trim: true, default: '', maxlength: 120 },
    registrationStatus: { type: String, enum: COMPANY_STATUSES, default: 'PENDING', index: true },
    lastVerifiedAt: { type: Date, default: null },
    lastError: { type: String, trim: true, default: '', maxlength: 300 },
    enabled: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, collection: 'companies' }
);

companySchema.index({ companyId: 1 }, { unique: true, name: 'unique_company_id' });
companySchema.index(
  { atsProvider: 1, atsBoardId: 1 },
  {
    unique: true,
    partialFilterExpression: { atsBoardId: { $type: 'string', $gt: '' } },
    name: 'unique_ats_board',
  }
);
companySchema.index({ atsProvider: 1, enabled: 1, registrationStatus: 1 });

export const Company =
  mongoose.models.Company || mongoose.model('Company', companySchema);

import mongoose from 'mongoose';

const OPERATION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const emailOperationSchema = new mongoose.Schema(
  {
    operationId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['normal', 'bulk'],
      required: true,
      default: 'normal',
    },
    status: {
      type: String,
      enum: [
        'pending',
        'running',
        'waiting_rate_limit',
        'completed',
        'completed_with_errors',
        'paused',
      ],
      required: true,
      default: 'pending',
    },
    jobTitle: {
      type: String,
      default: '',
      maxlength: 180,
    },
    companyName: {
      type: String,
      default: '',
      maxlength: 180,
    },
    jobDescription: {
      type: String,
      required: true,
      maxlength: 20000,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    attachResume: {
      type: Boolean,
      default: true,
    },
    totalCount: {
      type: Number,
      required: true,
      min: 1,
      max: 200,
    },
    aiConcurrency: {
      type: Number,
      default: 2,
      min: 1,
      max: 5,
    },
    aiSpacingMs: {
      type: Number,
      default: 350,
      min: 0,
      max: 30000,
    },
    gmailConcurrency: {
      type: Number,
      default: 1,
      min: 1,
      max: 3,
    },
    gmailSpacingMs: {
      type: Number,
      default: 250,
      min: 0,
      max: 30000,
    },
    lastError: {
      type: String,
      default: '',
      maxlength: 500,
    },
    rateLimitPausedUntil: {
      type: Date,
      default: null,
    },
    counts: {
      total: { type: Number, default: 0 },
      generated: { type: Number, default: 0 },
      sent: { type: Number, default: 0 },
      pending: { type: Number, default: 0 },
      generating: { type: Number, default: 0 },
      ready: { type: Number, default: 0 },
      sending: { type: Number, default: 0 },
      aiFailed: { type: Number, default: 0 },
      gmailFailed: { type: Number, default: 0 },
      uncertain: { type: Number, default: 0 },
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + OPERATION_TTL_MS),
    },
  },
  {
    timestamps: true,
    collection: 'email_operations',
  }
);

emailOperationSchema.index(
  { userId: 1, operationId: 1 },
  { unique: true, name: 'unique_user_email_operation' }
);
emailOperationSchema.index(
  { userId: 1, createdAt: -1 },
  { name: 'user_email_operations_recent' }
);
emailOperationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'ttl_email_operations' }
);

export const EmailOperation =
  mongoose.models.EmailOperation ||
  mongoose.model('EmailOperation', emailOperationSchema);

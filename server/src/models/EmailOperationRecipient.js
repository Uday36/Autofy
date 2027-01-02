import mongoose from 'mongoose';

const RECIPIENT_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const emailOperationRecipientSchema = new mongoose.Schema(
  {
    operationId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    recipientName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 160,
    },
    companyHint: {
      type: String,
      default: '',
      trim: true,
      maxlength: 160,
    },
    status: {
      type: String,
      enum: [
        'pending',
        'generating',
        'ready',
        'sending',
        'sent',
        'ai_failed',
        'failed',
        'uncertain',
      ],
      required: true,
      default: 'pending',
    },
    generationStatus: {
      type: String,
      enum: ['pending', 'generating', 'completed', 'failed'],
      default: 'pending',
    },
    sendStatus: {
      type: String,
      enum: ['pending', 'sending', 'sent', 'failed', 'uncertain'],
      default: 'pending',
    },
    subject: {
      type: String,
      default: '',
      maxlength: 200,
    },
    body: {
      type: String,
      default: '',
      maxlength: 12000,
    },
    warnings: {
      type: [String],
      default: [],
    },
    messageId: {
      type: String,
      default: null,
      maxlength: 160,
    },
    threadId: {
      type: String,
      default: null,
      maxlength: 160,
    },
    attachedResume: {
      type: Boolean,
      default: false,
    },
    fileName: {
      type: String,
      default: null,
      maxlength: 120,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    attemptCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    generateAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    sendAttempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastError: {
      type: String,
      default: '',
      maxlength: 500,
    },
    lastErrorCode: {
      type: String,
      default: '',
      maxlength: 80,
    },
    lastErrorSource: {
      type: String,
      default: '',
      maxlength: 80,
    },
    lastAttemptAt: {
      type: Date,
      default: null,
    },
    nextRetryAt: {
      type: Date,
      default: null,
    },
    deliveryVerificationState: {
      type: String,
      enum: ['not_needed', 'pending', 'confirmed_sent', 'confirmed_absent', 'unverifiable'],
      default: 'not_needed',
    },
    deliveryVerificationNote: {
      type: String,
      default: '',
      maxlength: 300,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    leaseExpiresAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + RECIPIENT_TTL_MS),
    },
  },
  {
    timestamps: true,
    collection: 'email_operation_recipients',
  }
);

emailOperationRecipientSchema.index(
  { userId: 1, operationId: 1, recipientEmail: 1 },
  { unique: true, name: 'unique_user_op_recipient' }
);
emailOperationRecipientSchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true, name: 'unique_user_recipient_idempotency' }
);
emailOperationRecipientSchema.index(
  { userId: 1, operationId: 1, status: 1 },
  { name: 'user_op_recipient_status' }
);
emailOperationRecipientSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'ttl_email_operation_recipients' }
);

export const EmailOperationRecipient =
  mongoose.models.EmailOperationRecipient ||
  mongoose.model('EmailOperationRecipient', emailOperationRecipientSchema);

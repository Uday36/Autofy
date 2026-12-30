import mongoose from 'mongoose';

const emailSendRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    status: {
      type: String,
      enum: ['in_flight', 'sent'],
      required: true,
      default: 'in_flight',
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
    sentAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'email_send_records',
  }
);

emailSendRecordSchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true, name: 'unique_user_email_idempotency' }
);
emailSendRecordSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, name: 'ttl_email_send_records' }
);

export const EmailSendRecord =
  mongoose.models.EmailSendRecord ||
  mongoose.model('EmailSendRecord', emailSendRecordSchema);

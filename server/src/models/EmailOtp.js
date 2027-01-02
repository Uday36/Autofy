import mongoose from 'mongoose';

const emailOtpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    codeHash: {
      type: String,
      required: true,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      required: true,
      min: 1,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
    lastSentAt: {
      type: Date,
      required: true,
    },
    environment: {
      type: String,
      default: 'production',
      trim: true,
      maxlength: 24,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'email_otps',
  }
);

emailOtpSchema.index(
  { email: 1, environment: 1, createdAt: -1 },
  { name: 'idx_otp_email_env_created' }
);
emailOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'ttl_otp_expires' });

export const EmailOtp =
  mongoose.models.EmailOtp || mongoose.model('EmailOtp', emailOtpSchema);

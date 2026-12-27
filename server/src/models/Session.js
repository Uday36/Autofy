import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    familyId: {
      type: String,
      required: true,
    },
    refreshTokenHash: {
      type: String,
      required: true,
      select: false,
    },
    previousRefreshTokenHash: {
      type: String,
      default: null,
      select: false,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    revokedReason: {
      type: String,
      enum: ['logout', 'reuse_detected', 'account_inactive', null],
      default: null,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
    userAgent: {
      type: String,
      default: null,
      maxlength: 256,
    },
  },
  {
    timestamps: true,
    collection: 'sessions',
  }
);

sessionSchema.index({ userId: 1, revokedAt: 1 }, { name: 'idx_session_user_revoked' });
sessionSchema.index({ familyId: 1 }, { name: 'idx_session_family' });
sessionSchema.index({ refreshTokenHash: 1 }, { unique: true, name: 'unique_refresh_hash' });
sessionSchema.index(
  { previousRefreshTokenHash: 1 },
  {
    partialFilterExpression: { previousRefreshTokenHash: { $type: 'string' } },
    name: 'idx_session_prev_refresh_hash',
  }
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'ttl_session_expires' });

export const Session =
  mongoose.models.Session || mongoose.model('Session', sessionSchema);

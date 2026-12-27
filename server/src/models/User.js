import mongoose from 'mongoose';
import { ACCOUNT_STATUS, AUTH_PROVIDERS } from '../../../shared/constants.js';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    googleSub: {
      type: String,
      trim: true,
      default: undefined,
    },
    providers: {
      type: [String],
      enum: Object.values(AUTH_PROVIDERS),
      default: [],
    },
    status: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.ACTIVE,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.index({ email: 1 }, { unique: true, name: 'unique_email' });
userSchema.index(
  { googleSub: 1 },
  {
    unique: true,
    partialFilterExpression: { googleSub: { $type: 'string' } },
    name: 'unique_google_sub',
  }
);
userSchema.index({ status: 1 }, { name: 'idx_user_status' });

export function toPublicUser(user) {
  return {
    id: String(user._id),
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    providers: Array.isArray(user.providers) ? [...user.providers] : [],
    status: user.status,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt ? user.createdAt.toISOString() : null,
  };
}

export const User = mongoose.models.User || mongoose.model('User', userSchema);

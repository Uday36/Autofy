import mongoose from 'mongoose';

const gmailConnectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    scope: {
      type: String,
      required: true,
      trim: true,
      default: 'https://www.googleapis.com/auth/gmail.send',
    },
    encryptedRefreshToken: {
      type: String,
      required: true,
      select: false,
    },
    encryptedAccessToken: {
      type: String,
      default: null,
      select: false,
    },
    accessTokenExpiresAt: {
      type: Date,
      default: null,
    },
    connectedAt: {
      type: Date,
      default: () => new Date(),
    },
    lastUsedAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'gmail_connections',
  }
);

gmailConnectionSchema.index({ userId: 1 }, { unique: true, name: 'unique_gmail_connection_user' });

export function toPublicGmailConnectionStatus(doc) {
  if (!doc || doc.revokedAt) {
    return {
      connected: false,
      scope: null,
      connectedAt: null,
      lastUsedAt: null,
      needsReconnect: Boolean(doc?.revokedAt),
    };
  }
  return {
    connected: true,
    scope: doc.scope || 'https://www.googleapis.com/auth/gmail.send',
    connectedAt: doc.connectedAt ? new Date(doc.connectedAt).toISOString() : null,
    lastUsedAt: doc.lastUsedAt ? new Date(doc.lastUsedAt).toISOString() : null,
    needsReconnect: false,
  };
}

export const GmailConnection =
  mongoose.models.GmailConnection ||
  mongoose.model('GmailConnection', gmailConnectionSchema);

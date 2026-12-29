import mongoose from 'mongoose';

const discoveryRunSchema = new mongoose.Schema(
  {
    runId: { type: String, required: true, trim: true, maxlength: 140 },
    sourceId: { type: String, required: true, trim: true, maxlength: 80, index: true },
    taskId: { type: String, trim: true, default: '', maxlength: 140 },
    status: {
      type: String,
      enum: ['COMPLETED', 'FAILED', 'PARTIAL'],
      required: true,
      index: true,
    },
    startedAt: { type: Date, required: true },
    completedAt: { type: Date, required: true },
    durationMs: { type: Number, default: 0, min: 0 },
    fetchedCount: { type: Number, default: 0, min: 0 },
    normalizedCount: { type: Number, default: 0, min: 0 },
    upsertedCount: { type: Number, default: 0, min: 0 },
    mergedDuplicates: { type: Number, default: 0, min: 0 },
    closedCount: { type: Number, default: 0, min: 0 },
    unverifiedCount: { type: Number, default: 0, min: 0 },
    error: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true, collection: 'discovery_runs' }
);

discoveryRunSchema.index({ runId: 1 }, { unique: true, name: 'unique_discovery_run_id' });
discoveryRunSchema.index({ createdAt: -1 });

export const DiscoveryRun =
  mongoose.models.DiscoveryRun || mongoose.model('DiscoveryRun', discoveryRunSchema);

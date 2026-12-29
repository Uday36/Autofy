import mongoose from 'mongoose';

export const TASK_TYPES = Object.freeze([
  'SOURCE_SYNC',
  'ATS_SYNC',
  'CAREER_DISCOVER',
  'FRESHNESS_VERIFY',
]);

export const TASK_STATUSES = Object.freeze([
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'RETRY_SCHEDULED',
]);

const discoveryTaskSchema = new mongoose.Schema(
  {
    taskId: { type: String, required: true, trim: true, maxlength: 140 },
    sourceId: { type: String, required: true, trim: true, maxlength: 80, index: true },
    taskType: { type: String, enum: TASK_TYPES, required: true },
    status: { type: String, enum: TASK_STATUSES, default: 'PENDING', index: true },
    priority: { type: Number, default: 5, min: 1, max: 10 },
    scheduledAt: { type: Date, default: Date.now, index: true },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    lockedBy: { type: String, trim: true, default: '', maxlength: 120 },
    lockExpiresAt: { type: Date, default: null },
    retryCount: { type: Number, default: 0, min: 0 },
    maxRetries: { type: Number, default: 3, min: 0, max: 10 },
    checkpoint: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, trim: true, default: '', maxlength: 500 },
    resultSummary: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true, collection: 'discovery_tasks' }
);

discoveryTaskSchema.index({ taskId: 1 }, { unique: true, name: 'unique_discovery_task_id' });
discoveryTaskSchema.index({ status: 1, scheduledAt: 1, priority: -1 });
discoveryTaskSchema.index({ sourceId: 1, status: 1 });

export const DiscoveryTask =
  mongoose.models.DiscoveryTask || mongoose.model('DiscoveryTask', discoveryTaskSchema);

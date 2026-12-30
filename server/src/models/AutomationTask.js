import mongoose from 'mongoose';
import {
  AUTO_APPLY_MODES,
  TASK_STATUSES,
  TASK_WORKFLOWS,
} from '../../../shared/constants.js';

const automationTaskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    taskId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    tabId: {
      type: Number,
      default: null,
    },
    workflow: {
      type: String,
      enum: Object.values(TASK_WORKFLOWS),
      required: true,
      default: TASK_WORKFLOWS.AUTO_APPLY,
      index: true,
    },
    mode: {
      type: String,
      enum: ['', ...Object.values(AUTO_APPLY_MODES)],
      default: '',
    },
    portalId: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    portalName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    status: {
      type: String,
      enum: Object.values(TASK_STATUSES),
      required: true,
      default: TASK_STATUSES.RUNNING,
      index: true,
    },
    stage: {
      type: String,
      trim: true,
      default: 'idle',
      maxlength: 80,
    },
    stageMessage: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    progress: {
      current: { type: Number, default: 0, min: 0 },
      total: { type: Number, default: 0, min: 0 },
      filledCount: { type: Number, default: 0, min: 0 },
      stepsCompleted: { type: Number, default: 0, min: 0 },
      submittedCount: { type: Number, default: 0, min: 0 },
      targetLimit: { type: Number, default: null },
      unlimited: { type: Boolean, default: false },
    },
    jobContext: {
      jobId: { type: String, trim: true, default: '', maxlength: 320 },
      title: { type: String, trim: true, default: '', maxlength: 220 },
      company: { type: String, trim: true, default: '', maxlength: 180 },
      location: { type: String, trim: true, default: '', maxlength: 180 },
      url: { type: String, trim: true, default: '', maxlength: 900 },
    },
    pauseReason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 200,
    },
    error: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    recovery: {
      stepFingerprint: { type: String, trim: true, default: '', maxlength: 180 },
      entryHops: { type: Number, default: 0, min: 0 },
      lastUrl: { type: String, trim: true, default: '', maxlength: 900 },
      actionSignatures: { type: [String], default: [] },
    },
    submissionEvidence: {
      confirmed: { type: Boolean, default: false },
      confirmationText: { type: String, trim: true, default: '', maxlength: 300 },
      confirmedAt: { type: Date, default: null },
      url: { type: String, trim: true, default: '', maxlength: 900 },
    },
    leaseOwner: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    leaseExpiresAt: {
      type: Date,
      default: null,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'automation_tasks',
  }
);

automationTaskSchema.index(
  { userId: 1, taskId: 1 },
  { unique: true, name: 'unique_user_automation_task' }
);
automationTaskSchema.index({ userId: 1, status: 1, updatedAt: -1 });
automationTaskSchema.index({ userId: 1, workflow: 1, updatedAt: -1 });
automationTaskSchema.index({ userId: 1, 'submissionEvidence.confirmed': 1, 'jobContext.url': 1 });

export function toPublicAutomationTask(doc) {
  if (!doc) return null;
  return {
    id: String(doc._id || ''),
    taskId: String(doc.taskId || ''),
    tabId: Number.isInteger(doc.tabId) ? doc.tabId : null,
    workflow: doc.workflow || TASK_WORKFLOWS.AUTO_APPLY,
    mode: doc.mode || '',
    portalId: doc.portalId || '',
    portalName: doc.portalName || '',
    status: doc.status || TASK_STATUSES.RUNNING,
    stage: doc.stage || 'idle',
    stageMessage: doc.stageMessage || '',
    progress: {
      current: Number(doc.progress?.current) || 0,
      total: Number(doc.progress?.total) || 0,
      filledCount: Number(doc.progress?.filledCount) || 0,
      stepsCompleted: Number(doc.progress?.stepsCompleted) || 0,
      submittedCount: Number(doc.progress?.submittedCount) || 0,
      targetLimit:
        doc.progress?.targetLimit === null || doc.progress?.targetLimit === undefined
          ? null
          : Number(doc.progress.targetLimit),
      unlimited: Boolean(doc.progress?.unlimited),
    },
    jobContext: {
      jobId: doc.jobContext?.jobId || '',
      title: doc.jobContext?.title || '',
      company: doc.jobContext?.company || '',
      location: doc.jobContext?.location || '',
      url: doc.jobContext?.url || '',
    },
    pauseReason: doc.pauseReason || '',
    error: doc.error || '',
    recovery: {
      stepFingerprint: doc.recovery?.stepFingerprint || '',
      entryHops: Number(doc.recovery?.entryHops) || 0,
      lastUrl: doc.recovery?.lastUrl || '',
      actionSignatures: Array.isArray(doc.recovery?.actionSignatures)
        ? doc.recovery.actionSignatures.slice(-40)
        : [],
    },
    submissionEvidence: {
      confirmed: Boolean(doc.submissionEvidence?.confirmed),
      confirmationText: doc.submissionEvidence?.confirmationText || '',
      confirmedAt: doc.submissionEvidence?.confirmedAt || null,
      url: doc.submissionEvidence?.url || '',
    },
    lastActivityAt: doc.lastActivityAt || doc.updatedAt || null,
    createdAt: doc.createdAt || null,
    updatedAt: doc.updatedAt || null,
  };
}

export const AutomationTask =
  mongoose.models.AutomationTask || mongoose.model('AutomationTask', automationTaskSchema);

import { APPLIED_JOBS_TTL_DAYS, APPLIED_JOBS_TTL_MS, TASK_STATUSES } from '../../../shared/constants.js';
import { AppliedJob, toPublicAppliedJob } from '../models/AppliedJob.js';
import { AutomationTask, toPublicAutomationTask } from '../models/AutomationTask.js';
import { UserJobAction } from '../models/UserJobAction.js';
import { AppError } from '../utils/appError.js';

function sanitizeTaskUrl(raw = '') {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  try {
    const u = new URL(clean);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
    return u.toString().slice(0, 900);
  } catch {
    return '';
  }
}

export async function upsertAutomationTask(
  { userId, payload },
  { TaskModel = AutomationTask, ActionModel = UserJobAction } = {}
) {
  const now = new Date();
  const safeJobUrl = sanitizeTaskUrl(payload.jobContext?.url || '');
  const safeLastUrl = sanitizeTaskUrl(payload.recovery?.lastUrl || '');
  const safeEvidenceUrl = sanitizeTaskUrl(payload.submissionEvidence?.url || safeJobUrl);

  // Never allow status = 'submitted' unless explicit confirmation evidence is attached.
  const isConfirmed = Boolean(payload.submissionEvidence?.confirmed);
  let nextStatus = payload.status || TASK_STATUSES.RUNNING;
  if (nextStatus === TASK_STATUSES.SUBMITTED && !isConfirmed) {
    nextStatus = TASK_STATUSES.WAITING;
  }

  const update = {
    $set: {
      lastActivityAt: now,
      status: nextStatus,
      ...(payload.tabId !== undefined ? { tabId: payload.tabId } : {}),
      ...(payload.workflow ? { workflow: payload.workflow } : {}),
      ...(payload.mode !== undefined ? { mode: payload.mode } : {}),
      ...(payload.portalId !== undefined ? { portalId: payload.portalId } : {}),
      ...(payload.portalName !== undefined ? { portalName: payload.portalName } : {}),
      ...(payload.stage !== undefined ? { stage: payload.stage } : {}),
      ...(payload.stageMessage !== undefined ? { stageMessage: payload.stageMessage } : {}),
      ...(payload.pauseReason !== undefined ? { pauseReason: payload.pauseReason } : {}),
      ...(payload.error !== undefined ? { error: payload.error } : {}),
      ...(payload.leaseOwner !== undefined ? { leaseOwner: payload.leaseOwner } : {}),
      ...(payload.leaseDurationMs
        ? { leaseExpiresAt: new Date(now.getTime() + payload.leaseDurationMs) }
        : {}),
    },
    $setOnInsert: {
      userId,
      taskId: payload.taskId,
    },
  };

  if (payload.progress) {
    for (const [key, val] of Object.entries(payload.progress)) {
      if (val !== undefined) {
        update.$set[`progress.${key}`] = val;
      }
    }
  }
  if (payload.jobContext) {
    update.$set.jobContext = {
      jobId: payload.jobContext.jobId || '',
      title: payload.jobContext.title || '',
      company: payload.jobContext.company || '',
      location: payload.jobContext.location || '',
      url: safeJobUrl,
    };
  }
  if (payload.recovery) {
    update.$set.recovery = {
      stepFingerprint: payload.recovery.stepFingerprint || '',
      entryHops: Number(payload.recovery.entryHops) || 0,
      lastUrl: safeLastUrl,
      actionSignatures: Array.isArray(payload.recovery.actionSignatures)
        ? payload.recovery.actionSignatures.slice(-40)
        : [],
    };
  }
  if (isConfirmed) {
    update.$set.submissionEvidence = {
      confirmed: true,
      confirmationText: String(payload.submissionEvidence.confirmationText || '').slice(0, 300),
      confirmedAt: payload.submissionEvidence.confirmedAt
        ? new Date(payload.submissionEvidence.confirmedAt)
        : now,
      url: safeEvidenceUrl,
    };
  }

  const doc = await TaskModel.findOneAndUpdate(
    { userId, taskId: payload.taskId },
    update,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();

  // Mirror confirmed submissions into UserJobAction (`applied`) AND the 3-day TTL AppliedJob collection.
  if (isConfirmed && safeEvidenceUrl) {
    const canonicalJobId = String(payload.jobContext?.jobId || safeEvidenceUrl).slice(0, 320);
    if (ActionModel?.findOneAndUpdate) {
      await ActionModel.findOneAndUpdate(
        { userId, jobId: canonicalJobId, action: 'applied' },
        {
          $set: {
            canonicalUrl: safeEvidenceUrl.slice(0, 800),
            metadata: {
              title: payload.jobContext?.title || '',
              company: payload.jobContext?.company || '',
              confirmedAt: now.toISOString(),
              source: 'submission_confirmed',
            },
          },
        },
        { upsert: true, new: true }
      ).catch(() => {});
    }
    const confirmedDate = payload.submissionEvidence?.confirmedAt
      ? new Date(payload.submissionEvidence.confirmedAt)
      : now;
    await recordConfirmedAppliedJob(
      {
        userId,
        payload: {
          jobKey: canonicalJobId,
          jobTitle: payload.jobContext?.title || '',
          companyName: payload.jobContext?.company || '',
          portal: payload.portalName || payload.portalId || '',
          jobUrl: safeEvidenceUrl,
          confirmationText: payload.submissionEvidence?.confirmationText || '',
          confirmed: true,
          appliedAt: confirmedDate,
        },
      }
    ).catch(() => {});
  }

  return toPublicAutomationTask(doc);
}

export async function listAutomationTasks(
  { userId, workflow, status, limit = 50 },
  { TaskModel = AutomationTask } = {}
) {
  const filter = { userId };
  if (workflow) filter.workflow = workflow;
  if (status) filter.status = status;

  const docs = await TaskModel.find(filter)
    .sort({ lastActivityAt: -1, updatedAt: -1 })
    .limit(Math.min(Math.max(1, Number(limit) || 50), 100))
    .lean();

  const items = docs.map(toPublicAutomationTask);
  const confirmedSubmissions = await countConfirmedSubmissions({ userId }, { TaskModel });
  return { items, confirmedSubmissions };
}

export async function getAutomationTask(
  { userId, taskId },
  { TaskModel = AutomationTask } = {}
) {
  const doc = await TaskModel.findOne({ userId, taskId }).lean();
  if (!doc) {
    throw new AppError(404, 'Task not found.', { code: 'TASK_NOT_FOUND' });
  }
  return toPublicAutomationTask(doc);
}

export async function updateAutomationTaskStatus(
  { userId, taskId, patch },
  { TaskModel = AutomationTask, ActionModel = UserJobAction } = {}
) {
  const existing = await TaskModel.findOne({ userId, taskId }).lean();
  if (!existing) {
    throw new AppError(404, 'Task not found.', { code: 'TASK_NOT_FOUND' });
  }

  return upsertAutomationTask(
    {
      userId,
      payload: {
        taskId,
        status: patch.status,
        stage: patch.stage,
        stageMessage: patch.stageMessage,
        pauseReason: patch.pauseReason,
        error: patch.error,
        submissionEvidence: patch.submissionEvidence,
        jobContext: existing.jobContext,
      },
    },
    { TaskModel, ActionModel }
  );
}

export async function stopAllAutomationTasks(
  { userId },
  { TaskModel = AutomationTask } = {}
) {
  const now = new Date();
  // Stops ONLY active/waiting/paused tasks — never deletes historical records!
  const result = await TaskModel.updateMany(
    {
      userId,
      status: { $in: [TASK_STATUSES.RUNNING, TASK_STATUSES.WAITING, TASK_STATUSES.PAUSED] },
    },
    {
      $set: {
        status: TASK_STATUSES.STOPPED,
        stage: 'stopped',
        stageMessage: 'Stopped by user (Stop All).',
        lastActivityAt: now,
        leaseExpiresAt: null,
      },
    }
  );
  return {
    stoppedCount: Number(result?.modifiedCount) || 0,
  };
}

/**
 * Counts unique confirmed submissions for a user.
 * Unconfirmed forms, filled drafts, and final-review pages NEVER count.
 */
export async function countConfirmedSubmissions(
  { userId },
  { TaskModel = AutomationTask } = {}
) {
  const docs = await TaskModel.find({
    userId,
    'submissionEvidence.confirmed': true,
  })
    .select('jobContext.url submissionEvidence.url')
    .lean();

  const seenUrls = new Set();
  for (const doc of docs || []) {
    const raw = doc?.submissionEvidence?.url || doc?.jobContext?.url || '';
    const key = sanitizeTaskUrl(raw).split('#')[0].split('?')[0].toLowerCase();
    if (key) seenUrls.add(key);
  }
  return seenUrls.size || (docs || []).length;
}

/**
 * Records a strictly CONFIRMED applied job in the dedicated 3-day TTL `applied_jobs` collection.
 * Never records discovered, opened, prepared, filled, or unconfirmed applications.
 */
export async function recordConfirmedAppliedJob(
  { userId, payload = {} },
  { AppliedJobModel = AppliedJob } = {}
) {
  if (!payload.confirmed) {
    throw new AppError(400, 'Only confirmed submissions can be recorded in Applied Jobs.', {
      code: 'SUBMISSION_NOT_CONFIRMED',
    });
  }
  const safeUrl = sanitizeTaskUrl(payload.jobUrl || '');
  const jobKey = String(payload.jobKey || safeUrl || '')
    .trim()
    .toLowerCase()
    .slice(0, 360);
  if (!jobKey) {
    throw new AppError(400, 'A canonical job identifier or URL is required.', {
      code: 'JOB_KEY_REQUIRED',
    });
  }

  const parsedAppliedAt = payload.appliedAt ? new Date(payload.appliedAt) : new Date();
  const appliedAt = Number.isNaN(parsedAppliedAt.getTime()) ? new Date() : parsedAppliedAt;
  const expiresAt = new Date(appliedAt.getTime() + APPLIED_JOBS_TTL_MS);

  const doc = await AppliedJobModel.findOneAndUpdate(
    { userId, jobKey },
    {
      $set: {
        jobTitle: String(payload.jobTitle || '').trim().slice(0, 220),
        companyName: String(payload.companyName || '').trim().slice(0, 180),
        portal: String(payload.portal || '').trim().slice(0, 120),
        jobUrl: safeUrl,
        status: 'submitted_confirmed',
        confirmationText: String(payload.confirmationText || '').trim().slice(0, 300),
        appliedAt,
        expiresAt,
      },
      $setOnInsert: {
        userId,
        jobKey,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).lean();

  return toPublicAppliedJob(doc);
}

/**
 * Lists strictly non-expired, confirmed applied jobs for the authenticated user.
 * Filters `expiresAt > now` at query time so expired records are never returned
 * even before MongoDB's background TTL monitor removes them.
 */
export async function listAppliedJobs(
  { userId, limit = 100 },
  { AppliedJobModel = AppliedJob, now = new Date() } = {}
) {
  const safeLimit = Math.min(Math.max(1, Number(limit) || 100), 250);
  const filter = {
    userId,
    status: 'submitted_confirmed',
    expiresAt: { $gt: now },
  };
  const [docs, total] = await Promise.all([
    AppliedJobModel.find(filter)
      .sort({ appliedAt: -1 })
      .limit(safeLimit)
      .lean(),
    AppliedJobModel.countDocuments(filter),
  ]);
  return {
    items: (docs || []).map(toPublicAppliedJob),
    total: Number(total) || (docs || []).length,
    ttlDays: APPLIED_JOBS_TTL_DAYS,
  };
}

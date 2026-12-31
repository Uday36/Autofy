import { runGeminiAgentDecision } from '../services/aiProviderService.js';
import {
  getAutomationTask,
  listAppliedJobs,
  listAutomationTasks,
  recordConfirmedAppliedJob,
  stopAllAutomationTasks,
  updateAutomationTaskStatus,
  upsertAutomationTask,
} from '../services/agentTaskService.js';

export async function handleAgentReason(req, res, next) {
  try {
    const result = await runGeminiAgentDecision({
      observation: req.body.observation,
      jobContext: req.body.jobContext,
      history: req.body.history,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleUpsertTask(req, res, next) {
  try {
    const task = await upsertAutomationTask({
      userId: req.auth.userId,
      payload: req.body,
    });
    return res.status(200).json({ task });
  } catch (error) {
    return next(error);
  }
}

export async function handleListTasks(req, res, next) {
  try {
    const result = await listAutomationTasks({
      userId: req.auth.userId,
      workflow: req.query.workflow,
      status: req.query.status,
      limit: req.query.limit,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleGetTask(req, res, next) {
  try {
    const task = await getAutomationTask({
      userId: req.auth.userId,
      taskId: req.params.taskId,
    });
    return res.status(200).json({ task });
  } catch (error) {
    return next(error);
  }
}

export async function handlePatchTaskStatus(req, res, next) {
  try {
    const task = await updateAutomationTaskStatus({
      userId: req.auth.userId,
      taskId: req.params.taskId,
      patch: req.body,
    });
    return res.status(200).json({ task });
  } catch (error) {
    return next(error);
  }
}

export async function handleStopAllTasks(req, res, next) {
  try {
    const result = await stopAllAutomationTasks({
      userId: req.auth.userId,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleListAppliedJobs(req, res, next) {
  try {
    const result = await listAppliedJobs({
      userId: req.auth.userId,
      limit: req.query.limit,
    });
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function handleRecordAppliedJob(req, res, next) {
  try {
    const record = await recordConfirmedAppliedJob({
      userId: req.auth.userId,
      payload: req.body || {},
    });
    return res.status(201).json({ item: record });
  } catch (error) {
    return next(error);
  }
}

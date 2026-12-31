import { Router } from 'express';
import {
  handleAgentReason,
  handleGetTask,
  handleListAppliedJobs,
  handleListTasks,
  handlePatchTaskStatus,
  handleRecordAppliedJob,
  handleStopAllTasks,
  handleUpsertTask,
} from '../controllers/agentController.js';
import { requireAuth } from '../middleware/auth.js';
import { agentReasonLimiter, agentTaskLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { agentReasonSchema } from '../validators/agentValidators.js';
import {
  taskStatusPatchSchema,
  upsertTaskSchema,
} from '../validators/agentTaskValidators.js';

const router = Router();

router.use(requireAuth);
router.post('/reason', agentReasonLimiter, validateBody(agentReasonSchema), handleAgentReason);
router.get('/applied-jobs', agentTaskLimiter, handleListAppliedJobs);
router.post('/applied-jobs', agentTaskLimiter, handleRecordAppliedJob);
router.get('/tasks', agentTaskLimiter, handleListTasks);
router.post('/tasks', agentTaskLimiter, validateBody(upsertTaskSchema), handleUpsertTask);
router.post('/tasks/stop-all', agentTaskLimiter, handleStopAllTasks);
router.get('/tasks/:taskId', agentTaskLimiter, handleGetTask);
router.patch('/tasks/:taskId', agentTaskLimiter, validateBody(taskStatusPatchSchema), handlePatchTaskStatus);

export default router;

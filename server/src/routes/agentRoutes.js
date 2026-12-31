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
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { agentReasonSchema } from '../validators/agentValidators.js';
import {
  taskStatusPatchSchema,
  upsertTaskSchema,
} from '../validators/agentTaskValidators.js';

const router = Router();

router.use(requireAuth);
router.post('/reason', applicationAnswerLimiter, validateBody(agentReasonSchema), handleAgentReason);
router.get('/applied-jobs', handleListAppliedJobs);
router.post('/applied-jobs', handleRecordAppliedJob);
router.get('/tasks', handleListTasks);
router.post('/tasks', validateBody(upsertTaskSchema), handleUpsertTask);
router.post('/tasks/stop-all', handleStopAllTasks);
router.get('/tasks/:taskId', handleGetTask);
router.patch('/tasks/:taskId', validateBody(taskStatusPatchSchema), handlePatchTaskStatus);

export default router;

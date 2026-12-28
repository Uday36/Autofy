import { Router } from 'express';
import { handleAgentReason } from '../controllers/agentController.js';
import { requireAuth } from '../middleware/auth.js';
import { applicationAnswerLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { agentReasonSchema } from '../validators/agentValidators.js';

const router = Router();

router.use(requireAuth);
router.post('/reason', applicationAnswerLimiter, validateBody(agentReasonSchema), handleAgentReason);

export default router;

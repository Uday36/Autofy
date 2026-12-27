import { Router } from 'express';
import { z } from 'zod';
import {
  handleDeleteUserAccount,
  handleExportUserData,
} from '../controllers/accountController.js';
import { requireAuth } from '../middleware/auth.js';
import { accountActionLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';

const deleteAccountSchema = z
  .object({
    confirm: z
      .string({ required_error: 'Type DELETE to confirm permanent account deletion.' })
      .refine((value) => value === 'DELETE', {
        message: 'Type DELETE to confirm permanent account deletion.',
      }),
  })
  .strict();

const router = Router();

router.use(requireAuth);
router.use(accountActionLimiter);

router.get('/export', handleExportUserData);
router.delete('/', validateBody(deleteAccountSchema), handleDeleteUserAccount);

export default router;

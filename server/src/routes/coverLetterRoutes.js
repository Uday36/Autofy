import { Router } from 'express';
import {
  handleDeleteCoverLetter,
  handleDownloadCoverLetterPdf,
  handleGenerateCoverLetter,
  handleGetCoverLetter,
  handleListCoverLetters,
  handleRegenerateCoverLetter,
  handleUpdateCoverLetter,
} from '../controllers/coverLetterController.js';
import { requireAuth } from '../middleware/auth.js';
import { coverLetterLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  generateCoverLetterSchema,
  regenerateCoverLetterSchema,
  updateCoverLetterSchema,
} from '../validators/coverLetterValidators.js';

const router = Router();

// Every cover letter route requires authentication and enforces user ownership via req.auth.userId.
router.use(requireAuth);

router.post('/', coverLetterLimiter, validateBody(generateCoverLetterSchema), handleGenerateCoverLetter);
router.post('/:id/regenerate', coverLetterLimiter, validateBody(regenerateCoverLetterSchema), handleRegenerateCoverLetter);
router.get('/', handleListCoverLetters);
router.get('/:id', handleGetCoverLetter);
router.put('/:id', validateBody(updateCoverLetterSchema), handleUpdateCoverLetter);
router.get('/:id/download', handleDownloadCoverLetterPdf);
router.delete('/:id', handleDeleteCoverLetter);

export default router;

import { Router } from 'express';
import {
  getHealthStatus,
  getLivenessStatus,
  getReadinessStatus,
} from '../controllers/healthController.js';

const router = Router();

router.get('/', getHealthStatus);
router.get('/live', getLivenessStatus);
router.get('/ready', getReadinessStatus);

export default router;

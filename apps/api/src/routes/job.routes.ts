import { Router } from 'express';
import { jobController } from '@/controllers/job.controller';
import { authMiddleware } from '@/middlewares/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/:jobId', jobController.getStatus);

export default router;

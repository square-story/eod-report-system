import { Router } from 'express';
import { activityController } from '@/controllers/activity.controller';
import { authMiddleware } from '@/middlewares/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/', activityController.create);
router.get('/', activityController.list);
router.delete('/:id', activityController.remove);

export default router;

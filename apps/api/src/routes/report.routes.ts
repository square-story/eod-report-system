import { Router } from 'express';
import { reportController } from '@/controllers/report.controller';
import { authMiddleware } from '@/middlewares/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/generate', reportController.generate);
router.get('/', reportController.list);
router.get('/:id', reportController.getOne);
router.patch('/:id', reportController.update);
router.delete('/:id', reportController.remove);

export default router;

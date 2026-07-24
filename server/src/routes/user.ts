import { Router } from 'express';
import { userController } from '../controllers/user';
import { authMiddleware, roleMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/', roleMiddleware('admin'), userController.list);
router.get('/repairers', userController.repairers); // 派单选择，巡检也可用
router.get('/:id', roleMiddleware('admin'), userController.detail);
router.post('/', roleMiddleware('admin'), userController.create);
router.put('/:id', roleMiddleware('admin'), userController.update);
router.delete('/:id', roleMiddleware('admin'), userController.delete);

export default router;

import { Router } from 'express';
import { departmentController } from '../controllers/department';
import { authMiddleware, roleMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/', departmentController.list);
router.get('/tree', departmentController.tree);

router.post('/', roleMiddleware('admin'), departmentController.create);
router.put('/:id', roleMiddleware('admin'), departmentController.update);
router.delete('/:id', roleMiddleware('admin'), departmentController.remove);

export default router;

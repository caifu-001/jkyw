import { Router } from 'express';
import { workOrderController } from '../controllers/workOrder';
import { authMiddleware, roleMiddleware } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

// 所有角色可查看
router.get('/', workOrderController.list);
router.get('/stats', workOrderController.stats);
router.get('/:id', workOrderController.detail);

// 故障上报（巡检/管理员/甲方均可）
router.post('/', roleMiddleware('admin', 'inspector', 'owner'), workOrderController.create);

// 派单（管理员）
router.put('/:id/assign', roleMiddleware('admin'), workOrderController.assign);

// 维修操作（维修人员）
router.put('/:id/start', roleMiddleware('repair', 'admin'), workOrderController.startRepair);
router.put('/:id/complete', roleMiddleware('repair', 'admin'), workOrderController.completeRepair);

// 确认完成（巡检/管理员/甲方）
router.put('/:id/confirm', roleMiddleware('admin', 'inspector', 'owner'), workOrderController.confirm);

// 关闭工单（管理员）
router.put('/:id/close', roleMiddleware('admin'), workOrderController.close);

export default router;

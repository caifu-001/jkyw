import { Router } from 'express';
import { cameraController } from '../controllers/camera';
import { authMiddleware, roleMiddleware } from '../middleware/auth';

const router = Router();

// 所有接口需要登录
router.use(authMiddleware);

// 查询
router.get('/', cameraController.list);
router.get('/stats', cameraController.stats);
router.get('/geo', cameraController.geoData);
router.get('/:id', cameraController.detail);

// CUD 操作需要管理员权限
router.post('/', roleMiddleware('admin'), cameraController.create);
router.put('/:id', roleMiddleware('admin'), cameraController.update);
router.delete('/:id', roleMiddleware('admin'), cameraController.delete);
router.post('/batch-import', roleMiddleware('admin'), cameraController.batchImport);

// 二维码生成（管理员）
router.post('/:id/qrcode', roleMiddleware('admin'), cameraController.generateQrCode);
router.post('/batch-qrcode', roleMiddleware('admin'), cameraController.batchQrCode);

// 平台同步（管理员）
router.post('/sync/hikvision', roleMiddleware('admin'), cameraController.syncHikvision);
router.post('/sync/dahua', roleMiddleware('admin'), cameraController.syncDahua);

export default router;

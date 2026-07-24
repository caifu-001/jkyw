import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import WorkOrderModel from '../models/workOrder';
import CameraModel from '../models/camera';

export const workOrderController = {
  // 工单列表
  async list(req: AuthRequest, res: Response) {
    const result = await WorkOrderModel.list(req.query as any);
    res.json({ code: 0, data: result });
  },

  // 工单详情
  async detail(req: AuthRequest, res: Response) {
    const order = await WorkOrderModel.getById(Number(req.params.id));
    if (!order) return res.status(404).json({ code: 404, message: '工单不存在' });
    res.json({ code: 0, data: order });
  },

  // 创建工单（故障上报）
  async create(req: AuthRequest, res: Response) {
    try {
      const { camera_id, fault_type, fault_desc, fault_level, photo_urls } = req.body;
      if (!camera_id || !fault_type || !fault_desc) {
        return res.status(400).json({ code: 400, message: '请填写完整信息' });
      }
      const data = await WorkOrderModel.create({
        camera_id, fault_type, fault_desc, fault_level: fault_level || 'minor',
        reporter_id: req.user!.id, photo_urls: photo_urls || [],
        status: 'pending', assigned_to: null, order_no: '', repair_desc: '', repair_photos: null,
      });

      // 自动将摄像头状态改为故障
      await CameraModel.update(camera_id, { status: 'fault' } as any);

      res.json({ code: 0, data, message: '故障工单已提交' });
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message });
    }
  },

  // 派单（管理员操作）
  async assign(req: AuthRequest, res: Response) {
    const { assigned_to } = req.body;
    await WorkOrderModel.assign(Number(req.params.id), assigned_to);
    res.json({ code: 0, message: '派单成功' });
  },

  // 开始维修
  async startRepair(req: AuthRequest, res: Response) {
    await WorkOrderModel.startRepair(Number(req.params.id));
    res.json({ code: 0, message: '已开始维修' });
  },

  // 维修完成
  async completeRepair(req: AuthRequest, res: Response) {
    const { repair_desc, repair_photos } = req.body;
    await WorkOrderModel.completeRepair(Number(req.params.id), { repair_desc, repair_photos });
    res.json({ code: 0, message: '维修完成，待确认' });
  },

  // 确认完成（巡检/甲方确认）
  async confirm(req: AuthRequest, res: Response) {
    const order = await WorkOrderModel.getById(Number(req.params.id));
    await WorkOrderModel.confirm(Number(req.params.id));
    // 恢复摄像头状态
    if (order) {
      await CameraModel.update(order.camera_id, { status: 'normal' } as any);
    }
    res.json({ code: 0, message: '已确认完成' });
  },

  // 关闭工单
  async close(req: AuthRequest, res: Response) {
    await WorkOrderModel.close(Number(req.params.id));
    res.json({ code: 0, message: '工单已关闭' });
  },

  // 工单统计
  async stats(req: AuthRequest, res: Response) {
    const data = await WorkOrderModel.stats(req.query as any);
    res.json({ code: 0, data });
  },
};

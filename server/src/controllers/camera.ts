import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import CameraModel from '../models/camera';
import QrCodeService from '../services/qrcode';
import hikvisionService from '../services/hikvision';
import dahuaService from '../services/dahua';

export const cameraController = {
  // 获取摄像头列表（分页+筛选）
  async list(req: AuthRequest, res: Response) {
    const result = await CameraModel.list(req.query as any);
    res.json({ code: 0, data: result });
  },

  // 获取摄像头详情
  async detail(req: AuthRequest, res: Response) {
    const camera = await CameraModel.getById(Number(req.params.id));
    if (!camera) return res.status(404).json({ code: 404, message: '摄像头不存在' });
    res.json({ code: 0, data: camera });
  },

  // 通过编号获取详情（扫码查看看）
  async detailByCode(req: AuthRequest, res: Response) {
    const camera = await CameraModel.getByCode(req.params.code);
    if (!camera) return res.status(404).json({ code: 404, message: '摄像头不存在' });
    // 不要求登录也能查看基本信息
    const { qr_code_url, stream_url, platform_id, ...publicInfo } = camera as any;
    res.json({ code: 0, data: publicInfo });
  },

  // 新增摄像头
  async create(req: AuthRequest, res: Response) {
    try {
      const existing = await CameraModel.getByCode(req.body.code);
      if (existing) return res.status(400).json({ code: 400, message: '摄像头编号已存在' });
      await CameraModel.create(req.body);
      res.json({ code: 0, message: '创建成功' });
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message });
    }
  },

  // 更新摄像头
  async update(req: AuthRequest, res: Response) {
    try {
      await CameraModel.update(Number(req.params.id), req.body);
      res.json({ code: 0, message: '更新成功' });
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message });
    }
  },

  // 删除摄像头
  async delete(req: AuthRequest, res: Response) {
    await CameraModel.delete(Number(req.params.id));
    res.json({ code: 0, message: '删除成功' });
  },

  // 批量导入
  async batchImport(req: AuthRequest, res: Response) {
    try {
      const result = await CameraModel.batchImport(req.body);
      res.json({ code: 0, data: result, message: `导入完成：新增${result.inserted}，更新${result.updated}` });
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message });
    }
  },

  // 统计数据
  async stats(req: AuthRequest, res: Response) {
    const data = await CameraModel.stats();
    res.json({ code: 0, data });
  },

  // GIS地图数据
  async geoData(req: AuthRequest, res: Response) {
    const data = await CameraModel.geoList(req.query as any);
    res.json({ code: 0, data });
  },

  // 生成二维码
  async generateQrCode(req: AuthRequest, res: Response) {
    const camera = await CameraModel.getById(Number(req.params.id));
    if (!camera) return res.status(404).json({ code: 404, message: '摄像头不存在' });
    const qrUrl = await QrCodeService.generateImage(camera);
    await CameraModel.update(Number(req.params.id), { qr_code_url: qrUrl } as any);
    res.json({ code: 0, data: { qr_code_url: qrUrl } });
  },

  // 批量生成二维码
  async batchQrCode(req: AuthRequest, res: Response) {
    const { ids } = req.body;
    if (!ids || !ids.length) return res.status(400).json({ code: 400, message: '请选择摄像头' });
    const results: { id: number; code: string; qr_code_url: string }[] = [];
    for (const id of ids) {
      const camera = await CameraModel.getById(id);
      if (camera) {
        const qrCodeUrl = await QrCodeService.generateImage(camera);
        await CameraModel.update(id, { qr_code_url: qrCodeUrl } as any);
        results.push({ id: camera.id!, code: camera.code, qr_code_url: qrCodeUrl });
      }
    }
    res.json({ code: 0, data: results });
  },

  // 从海康同步
  async syncHikvision(req: AuthRequest, res: Response) {
    try {
      const result = await hikvisionService.syncAllDevices();
      res.json({ code: 0, data: result, message: `海康同步完成：总数${result.total}，成功${result.success}，失败${result.fail}` });
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message });
    }
  },

  // 从大华同步
  async syncDahua(req: AuthRequest, res: Response) {
    try {
      const result = await dahuaService.syncAllDevices();
      res.json({ code: 0, data: result, message: `大华同步完成：总数${result.total}，成功${result.success}，失败${result.fail}` });
    } catch (err: any) {
      res.status(500).json({ code: 500, message: err.message });
    }
  },
};

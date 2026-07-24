import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import UserModel from '../models/user';

export const userController = {
  // 用户列表
  async list(req: AuthRequest, res: Response) {
    const result = await UserModel.list(req.query as any);
    res.json({ code: 0, data: result });
  },

  // 用户详情
  async detail(req: AuthRequest, res: Response) {
    const user = await UserModel.findById(Number(req.params.id));
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
    const { password: _, ...info } = user;
    res.json({ code: 0, data: info });
  },

  // 创建用户
  async create(req: AuthRequest, res: Response) {
    const { username } = req.body;
    const existing = await UserModel.findByUsername(username);
    if (existing) return res.status(400).json({ code: 400, message: '用户名已存在' });
    await UserModel.create(req.body);
    res.json({ code: 0, message: '创建成功' });
  },

  // 更新用户
  async update(req: AuthRequest, res: Response) {
    await UserModel.update(Number(req.params.id), req.body);
    res.json({ code: 0, message: '更新成功' });
  },

  // 删除用户
  async delete(req: AuthRequest, res: Response) {
    await UserModel.delete(Number(req.params.id));
    res.json({ code: 0, message: '删除成功' });
  },

  // 获取维修人员列表（派单选择用）
  async repairers(req: AuthRequest, res: Response) {
    const data = await UserModel.getRepairers();
    res.json({ code: 0, data });
  },
};

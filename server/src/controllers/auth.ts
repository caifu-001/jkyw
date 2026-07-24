import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import UserModel from '../models/user';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'jkyw_jwt_secret_key_2024';

export const authController = {
  // 登录
  async login(req: AuthRequest, res: Response) {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '用户名和密码不能为空' });
    }
    const user = await UserModel.findByUsername(username);
    if (!user) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }
    if (user.status === 0) {
      return res.status(403).json({ code: 403, message: '账号已被禁用，请联系管理员' });
    }
    const valid = await UserModel.comparePassword(password, user.password);
    if (!valid) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, department_id: user.department_id },
      JWT_SECRET,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any }
    );

    const { password: _, ...userInfo } = user;
    res.json({
      code: 0,
      data: { token, user: userInfo },
      message: '登录成功',
    });
  },

  // 获取当前用户信息
  async me(req: AuthRequest, res: Response) {
    const user = await UserModel.findById(req.user!.id);
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' });
    }
    const { password: _, ...userInfo } = user;
    res.json({ code: 0, data: userInfo });
  },

  // 修改密码
  async changePassword(req: AuthRequest, res: Response) {
    const { oldPassword, newPassword } = req.body;
    const user = await UserModel.findById(req.user!.id);
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
    const valid = await UserModel.comparePassword(oldPassword, user.password);
    if (!valid) return res.status(400).json({ code: 400, message: '原密码错误' });
    await UserModel.update(req.user!.id, { password: newPassword } as any);
    res.json({ code: 0, message: '密码修改成功' });
  },
};

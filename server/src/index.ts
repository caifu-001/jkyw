import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import cameraRoutes from './routes/camera';
import workOrderRoutes from './routes/workOrder';
import departmentRoutes from './routes/department';
import { cameraController } from './controllers/camera';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 静态文件
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || './uploads')));

// 公开接口：扫码查看摄像头详情（无需登录）
app.get('/api/public/camera/:code', cameraController.detailByCode);

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/cameras', cameraRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/departments', departmentRoutes);

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ code: 0, message: 'OK', timestamp: new Date().toISOString() });
});

// 404
app.use((_req, res) => {
  res.status(404).json({ code: 404, message: '接口不存在' });
});

// 错误处理
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server Error:', err);
  res.status(500).json({ code: 500, message: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`🚀 监控运维平台服务端启动: http://localhost:${PORT}`);
});

export default app;

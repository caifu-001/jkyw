# 监控摄像头运维管理平台 (jkyw)

## 项目简介

本平台是监控摄像头全生命周期运维管理系统，支持摄像头信息管理、GIS地图定位、二维码扫码查询、故障上报-派单-维修-确认闭环流程、以及从海康/大华监控平台自动同步设备数据。

## 技术架构

| 层级 | 技术栈 |
|------|--------|
| 前端 | React 18 + TypeScript + Vite + Ant Design 5 + ECharts + Leaflet |
| 后端 | Node.js + Express + TypeScript + MySQL |
| 认证 | JWT (JSON Web Token) |
| 地图 | Leaflet (OpenStreetMap) |
| 二维码 | qrcode (Node端生成) |

## 四角色权限体系

| 角色 | 权限说明 |
|------|---------|
| **管理员 (admin)** | 全部功能：用户管理、摄像头CRUD、工单管理、派单、平台同步、二维码生成 |
| **巡检人员 (inspector)** | 查看摄像头、GIS地图、上报故障、确认维修完成、查看工单 |
| **维修人员 (repair)** | 查看分配给自己工单、开始维修、提交维修完成 |
| **甲方人员 (owner)** | 查看所有信息、上报故障、确认维修完成 |

## 快速开始

### 1. 安装依赖

```bash
npm run install:all
```

### 2. 配置数据库

编辑 `server/.env` 配置 MySQL 连接信息：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=jkyw
```

### 3. 初始化数据库

```bash
cd server
npm run db:init
```

### 4. 启动开发环境

```bash
npm run dev
```

- 前端: http://localhost:5173
- 后端: http://localhost:3001

### 5. 默认管理员账号

首次启动后，需手动在数据库中插入管理员账号（或通过API创建）：

```sql
INSERT INTO users (username, password, real_name, role, status) VALUES
('admin', '$2a$10$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', '管理员', 'admin', 1);
```

## 核心功能模块

### 📷 摄像头管理
- 手动录入/批量Excel导入摄像头信息
- 从海康威视/大华监控平台同步设备
- 生成摄像头二维码（扫码查看完整信息）
- 多维度筛选：状态、品牌、部门等
- 批量导出Excel

### 🗺️ GIS地图
- 基于Leaflet + OpenStreetMap的GIS地图
- 根据经纬度标注摄像头位置
- 不同颜色区分设备状态（正常/故障/离线）
- 点击标注查看详情

### 🔧 工单管理
- 故障上报 → 管理员派单 → 维修人员接单维修 → 确认完成 → 关闭
- 工单状态流转：待派单 → 已派单 → 维修中 → 已完成 → 已确认 → 已关闭
- 支持故障照片上传、维修描述记录

### 📱 二维码扫码
- 每个摄像头生成唯一二维码
- 二维码包含完整设备信息
- 无需登录即可扫码查看（公开接口）

### 🔄 平台同步
- 对接海康威视 Open Platform API
- 对接大华 Open Platform API
- 自动同步设备列表、状态、RTSP流地址
- 同步日志记录

### 👥 用户与部门管理
- 四角色权限控制
- 部门树形结构管理
- JWT Token认证

## API 接口

### 认证
- `POST /api/auth/login` - 登录
- `GET /api/auth/me` - 当前用户信息
- `POST /api/auth/change-password` - 修改密码

### 摄像头
- `GET /api/cameras` - 列表（分页+筛选）
- `GET /api/cameras/stats` - 统计数据
- `GET /api/cameras/geo` - GIS地图数据
- `GET /api/cameras/:id` - 详情
- `POST /api/cameras` - 新增（管理员）
- `PUT /api/cameras/:id` - 更新（管理员）
- `DELETE /api/cameras/:id` - 删除（管理员）
- `POST /api/cameras/batch-import` - 批量导入
- `POST /api/cameras/:id/qrcode` - 生成二维码
- `POST /api/cameras/batch-qrcode` - 批量生成二维码
- `POST /api/cameras/sync/hikvision` - 同步海康
- `POST /api/cameras/sync/dahua` - 同步大华

### 公开接口（扫码查看）
- `GET /api/public/camera/:code` - 通过编号查看摄像头详情

### 工单
- `GET /api/work-orders` - 列表
- `GET /api/work-orders/stats` - 统计
- `GET /api/work-orders/:id` - 详情
- `POST /api/work-orders` - 创建（故障上报）
- `PUT /api/work-orders/:id/assign` - 派单（管理员）
- `PUT /api/work-orders/:id/start` - 开始维修
- `PUT /api/work-orders/:id/complete` - 维修完成
- `PUT /api/work-orders/:id/confirm` - 确认完成
- `PUT /api/work-orders/:id/close` - 关闭工单

### 用户
- `GET /api/users` - 列表（管理员）
- `GET /api/users/repairers` - 维修人员列表
- `POST /api/users` - 创建
- `PUT /api/users/:id` - 更新
- `DELETE /api/users/:id` - 删除

### 部门
- `GET /api/departments` - 列表
- `GET /api/departments/tree` - 树形结构
- `POST /api/departments` - 创建
- `PUT /api/departments/:id` - 更新
- `DELETE /api/departments/:id` - 删除

## 配置海康/大华同步

编辑 `server/.env`：

```env
HIKVISION_APP_KEY=your_app_key
HIKVISION_APP_SECRET=your_app_secret
HIKVISION_BASE_URL=https://open.hikvision.com

DAHUA_APP_KEY=your_app_key
DAHUA_APP_SECRET=your_app_secret
DAHUA_BASE_URL=https://open.dahuasecurity.com
```

## 目录结构

```
jkyw/
├── server/                 # 后端服务
│   ├── src/
│   │   ├── config/         # 数据库配置、初始化脚本
│   │   ├── controllers/    # 控制器
│   │   ├── middleware/      # 中间件（认证、角色权限）
│   │   ├── models/         # 数据模型
│   │   ├── routes/         # 路由
│   │   ├── services/       # 外部服务（海康/大华/二维码）
│   │   └── index.ts        # 入口
│   └── .env                # 环境变量
├── client/                 # 前端应用
│   ├── src/
│   │   ├── components/     # 通用组件
│   │   ├── pages/          # 页面
│   │   ├── services/       # API服务
│   │   ├── store/          # 状态管理
│   │   ├── types/          # 类型定义
│   │   └── utils/          # 工具函数
│   └── vite.config.ts
└── README.md
```

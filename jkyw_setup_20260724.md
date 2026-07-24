# 监控运维管理平台搭建记录

## 时间
2026-07-24 12:20

## 背景
用户（代号 称呼）需要开发一个监控摄像头运维管理APP的网页版。仓库 https://github.com/caifu-001/jkyw.git 为空仓库，从零搭建。

## 需求
1. 每个摄像头贴二维码，包含IP、MAC、序列号、品牌、维保起止日期、所属部门、管理人员等
2. APP/网页扫码查看详细信息
3. 四角色：管理员、巡检人员、维修人员、甲方人员
4. 运维库：GIS定位、故障上报、派单、维修处理
5. 对接海康/大华监控平台获取设备信息

## 搭建结果
从零创建完整前后端工程，技术栈：
- 前端: React 18 + TypeScript + Vite + Ant Design 5 + ECharts + Leaflet
- 后端: Node.js + Express + TypeScript + MySQL + JWT

### 后端 (server/)
- 数据库: 7张表（部门、用户、摄像头、工单、巡检记录、同步日志、操作日志）
- 认证: JWT中间件 + 角色权限（authMiddleware + roleMiddleware）
- 海康/大华: API签名认证 + 设备列表拉取 + 状态同步 + 批量入库
- 二维码: qrcode库生成PNG，URL指向 /scan?code=xxx 页面

### 前端 (client/)
- 页面: 登录、仪表盘、摄像头列表/详情、扫码查看、工单列表/详情、用户管理、部门管理、GIS地图
- 扫码页无需登录（公开接口 /api/public/camera/:code）
- 地图使用 Leaflet + OSM（无需API Key）
- 仪表盘: 统计卡片 + ECharts饼图/柱状图 + 最近工单列表

### 待完成
- 安装依赖并验证构建
- 配置MySQL + 初始化表
- 创建管理员初始账号
- 后续: 实时视频预览、消息推送、移动端适配、定时巡检

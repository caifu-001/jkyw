import axios from 'axios';
import crypto from 'crypto';
import pool from '../config/database';

class HikvisionService {
  private appKey: string;
  private appSecret: string;
  private baseUrl: string;
  private accessToken: string | null = null;
  private tokenExpireAt: number = 0;

  constructor() {
    this.appKey = process.env.HIKVISION_APP_KEY || '';
    this.appSecret = process.env.HIKVISION_APP_SECRET || '';
    this.baseUrl = process.env.HIKVISION_BASE_URL || 'https://open.hikvision.com';
  }

  private generateSignature(url: string, body: string = ''): string {
    const content = this.appKey + url + body;
    return crypto.createHmac('sha256', this.appSecret).update(content).digest('base64');
  }

  private async getToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpireAt) {
      return this.accessToken;
    }
    // 海康开放平台需要通过内置API获取设备信息
    // 实际对接需要调用海康ISUP/OpenAPI接口
    // 这里提供接口框架，具体对接需海康的SDK和API凭证
    const url = '/api/v1/token';
    const sig = this.generateSignature(url);
    try {
      const res = await axios.post(`${this.baseUrl}${url}`, {}, {
        headers: {
          'App-Key': this.appKey,
          'App-Signature': sig,
        }
      });
      this.accessToken = res.data.data.accessToken;
      this.tokenExpireAt = Date.now() + (res.data.data.expireTime || 3600) * 1000;
      return this.accessToken!;
    } catch (err) {
      console.error('海康获取Token失败:', err);
      throw new Error('海康平台认证失败，请检查APP Key/Secret配置');
    }
  }

  // 获取设备列表
  async getDeviceList(pageNo = 1, pageSize = 100) {
    const token = await this.getToken();
    const url = `/api/v2/device/list?pageNo=${pageNo}&pageSize=${pageSize}`;
    const res = await axios.get(`${this.baseUrl}${url}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 获取单个设备详情
  async getDeviceDetail(deviceId: string) {
    const token = await this.getToken();
    const url = `/api/v2/device/${deviceId}`;
    const res = await axios.get(`${this.baseUrl}${url}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 获取设备通道列表（多路摄像头）
  async getCameraChannels(deviceId: string) {
    const token = await this.getToken();
    const url = `/api/v2/device/${deviceId}/channels`;
    const res = await axios.get(`${this.baseUrl}${url}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 获取设备状态（在线/离线）
  async getDeviceStatus(deviceIds: string[]) {
    const token = await this.getToken();
    const url = '/api/v2/device/status';
    const res = await axios.post(`${this.baseUrl}${url}`, { deviceIds }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 同步全部摄像头数据
  async syncAllDevices(): Promise<{ total: number; success: number; fail: number }> {
    try {
      let totalAttempted = 0;
      let successCount = 0;
      let failCount = 0;
      const list = await this.getDeviceList(1, 500);
      const devices = list.list || [];
      totalAttempted = devices.length;

      for (const device of devices) {
        try {
          const detail = await this.getDeviceDetail(device.deviceId);
          // 映射到本地摄像头数据格式
          const cameraData = {
            code: `HK-${device.deviceId}`,
            name: detail.name || device.name || '未命名',
            ip: detail.ip || device.ip || '',
            mac: detail.mac || '',
            serial_no: detail.serialNo || '',
            brand: 'Hikvision',
            model: detail.model || '',
            type: this.mapDeviceType(detail.deviceType),
            status: detail.status === 1 ? 'normal' : 'offline',
            department_id: null,
            manager_id: null,
            location: detail.position || '',
            longitude: detail.longitude || null,
            latitude: detail.latitude || null,
            resolution: detail.resolution || '',
            stream_url: detail.rtspUrl || '',
            qr_code_url: '',
            platform_type: 'hikvision',
            platform_id: device.deviceId,
            install_date: null,
            warranty_start: null,
            warranty_end: null,
            remark: `海康平台同步 - ${detail.description || ''}`,
          };

          const [existing] = await pool.query(
            'SELECT id FROM cameras WHERE platform_type = ? AND platform_id = ?',
            ['hikvision', device.deviceId]
          ) as any;

          if (existing.length > 0) {
            await pool.query(
              `UPDATE cameras SET name=?, ip=?, mac=?, serial_no=?, model=?, type=?, status=?, 
               location=?, longitude=?, latitude=?, resolution=?, stream_url=?, remark=?
               WHERE id=?`,
              [cameraData.name, cameraData.ip, cameraData.mac, cameraData.serial_no, cameraData.model,
               cameraData.type, cameraData.status, cameraData.location, cameraData.longitude,
               cameraData.latitude, cameraData.resolution, cameraData.stream_url, cameraData.remark,
               existing[0].id]
            );
          } else {
            await pool.query(
              `INSERT INTO cameras (code, name, ip, mac, serial_no, brand, model, type, status,
                department_id, manager_id, location, longitude, latitude, resolution, stream_url,
                platform_type, platform_id, remark)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [cameraData.code, cameraData.name, cameraData.ip, cameraData.mac, cameraData.serial_no,
               cameraData.brand, cameraData.model, cameraData.type, cameraData.status,
               cameraData.department_id, cameraData.manager_id, cameraData.location,
               cameraData.longitude, cameraData.latitude, cameraData.resolution, cameraData.stream_url,
               cameraData.platform_type, cameraData.platform_id, cameraData.remark]
            );
          }
          successCount++;
        } catch (err) {
          failCount++;
          console.error(`同步海康设备 ${device.deviceId} 失败:`, err);
        }
      }

      // 记录同步日志
      await pool.query(
        `INSERT INTO sync_logs (platform, action, total_count, success_count, fail_count, detail)
         VALUES (?, ?, ?, ?, ?, ?)`,
        ['hikvision', 'import', totalAttempted, successCount, failCount,
         `同步完成，成功${successCount}条，失败${failCount}条`]
      );

      return { total: totalAttempted, success: successCount, fail: failCount };
    } catch (err) {
      console.error('海康设备同步失败:', err);
      throw err;
    }
  }

  private mapDeviceType(type: string): string {
    const typeMap: Record<string, string> = {
      'IPC': 'bullet',
      'DOME': 'dome',
      'PTZ': 'ptz',
      'BOX': 'box',
      'FISHEYE': 'fisheye',
      'THERMAL': 'thermal',
    };
    return typeMap[type?.toUpperCase()] || 'bullet';
  }
}

export default new HikvisionService();

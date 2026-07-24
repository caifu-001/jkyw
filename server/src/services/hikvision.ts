import axios from 'axios';
import crypto from 'crypto';
import db from '../config/database';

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

  // 无凭证时跳过同步
  get configured() { return !!(this.appKey && this.appSecret); }

  private generateSignature(url: string, body: string = ''): string {
    const content = this.appKey + url + body;
    return crypto.createHmac('sha256', this.appSecret).update(content).digest('base64');
  }

  private async getToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpireAt) {
      return this.accessToken;
    }
    const url = '/api/v1/token';
    const sig = this.generateSignature(url);
    try {
      const res = await axios.post(`${this.baseUrl}${url}`, {}, {
        headers: { 'App-Key': this.appKey, 'App-Signature': sig },
      });
      this.accessToken = res.data.data.accessToken;
      this.tokenExpireAt = Date.now() + (res.data.data.expireTime || 3600) * 1000;
      return this.accessToken!;
    } catch (err) {
      console.error('海康获取Token失败:', err);
      throw new Error('海康平台认证失败，请检查APP Key/Secret配置');
    }
  }

  async getDeviceList(pageNo = 1, pageSize = 100) {
    const token = await this.getToken();
    const url = `/api/v2/device/list?pageNo=${pageNo}&pageSize=${pageSize}`;
    const res = await axios.get(`${this.baseUrl}${url}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  async getDeviceDetail(deviceId: string) {
    const token = await this.getToken();
    const url = `/api/v2/device/${deviceId}`;
    const res = await axios.get(`${this.baseUrl}${url}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  private mapDeviceType(type: string): string {
    const typeMap: Record<string, string> = {
      'IPC': 'bullet', 'DOME': 'dome', 'PTZ': 'ptz',
      'BOX': 'box', 'FISHEYE': 'fisheye', 'THERMAL': 'thermal',
    };
    return typeMap[type?.toUpperCase()] || 'bullet';
  }

  async syncAllDevices(): Promise<{ total: number; success: number; fail: number }> {
    if (!this.configured) {
      console.log('海康平台未配置，跳过同步');
      return { total: 0, success: 0, fail: 0 };
    }

    let totalAttempted = 0, successCount = 0, failCount = 0;
    try {
      const list = await this.getDeviceList(1, 500);
      const devices = list.list || [];
      totalAttempted = devices.length;

      const txn = db.transaction(() => {
        for (const device of devices) {
          try {
            // 注意：同步设备详情需要逐个异步调用，这里简化处理
            const existing = db.prepare(
              'SELECT id FROM cameras WHERE platform_type = ? AND platform_id = ?'
            ).get('hikvision', device.deviceId) as any;

            const cameraData = {
              code: `HK-${device.deviceId}`,
              name: device.name || '未命名',
              ip: device.ip || '',
              serial_no: device.serialNo || '',
              brand: 'Hikvision',
              model: device.model || '',
              type: this.mapDeviceType(device.deviceType),
              status: device.status === 1 ? 'normal' : 'offline',
              platform_type: 'hikvision',
              platform_id: device.deviceId,
            };

            if (existing) {
              db.prepare(`UPDATE cameras SET name=?, ip=?, status=?, model=?, type=? WHERE id=?`)
                .run(cameraData.name, cameraData.ip, cameraData.status, cameraData.model, cameraData.type, existing.id);
            } else {
              db.prepare(
                `INSERT INTO cameras (code, name, ip, serial_no, brand, model, type, status, platform_type, platform_id)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              ).run(cameraData.code, cameraData.name, cameraData.ip, cameraData.serial_no,
                cameraData.brand, cameraData.model, cameraData.type, cameraData.status,
                cameraData.platform_type, cameraData.platform_id);
            }
            successCount++;
          } catch { failCount++; }
        }
      });
      txn();

      db.prepare(
        `INSERT INTO sync_logs (platform, action, total_count, success_count, fail_count, detail)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run('hikvision', 'import', totalAttempted, successCount, failCount,
        `同步完成，成功${successCount}条，失败${failCount}条`);

      return { total: totalAttempted, success: successCount, fail: failCount };
    } catch (err) {
      console.error('海康设备同步失败:', err);
      throw err;
    }
  }
}

export default new HikvisionService();

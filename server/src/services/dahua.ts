import axios from 'axios';
import crypto from 'crypto';
import db from '../config/database';

class DahuaService {
  private appKey: string;
  private appSecret: string;
  private baseUrl: string;
  private accessToken: string | null = null;
  private tokenExpireAt: number = 0;

  constructor() {
    this.appKey = process.env.DAHUA_APP_KEY || '';
    this.appSecret = process.env.DAHUA_APP_SECRET || '';
    this.baseUrl = process.env.DAHUA_BASE_URL || 'https://open.dahuasecurity.com';
  }

  get configured() { return !!(this.appKey && this.appSecret); }

  private generateSignature(params: Record<string, string>): string {
    const sortedKeys = Object.keys(params).sort();
    const str = sortedKeys.map(k => `${k}=${params[k]}`).join('&');
    return crypto.createHmac('sha256', this.appSecret).update(str).digest('hex');
  }

  private async getToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpireAt) {
      return this.accessToken;
    }
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const params = { appId: this.appKey, timestamp, nonce: crypto.randomBytes(8).toString('hex') };
    const sign = this.generateSignature(params);
    try {
      const res = await axios.post(`${this.baseUrl}/api/oauth/token`, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Signature': sign }
      });
      this.accessToken = res.data.data.accessToken;
      this.tokenExpireAt = Date.now() + (res.data.data.expiresIn || 7200) * 1000;
      return this.accessToken!;
    } catch (err) {
      console.error('大华获取Token失败:', err);
      throw new Error('大华平台认证失败，请检查APP Key/Secret配置');
    }
  }

  async getDeviceList(pageNo = 1, pageSize = 100) {
    const token = await this.getToken();
    const url = `${this.baseUrl}/api/device/list`;
    const res = await axios.get(url, {
      params: { pageNo, pageSize },
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  private mapDeviceType(type: string): string {
    const typeMap: Record<string, string> = {
      'IPC': 'bullet', 'SPEEDDOME': 'dome', 'PTZ': 'ptz',
      'NVR': 'other', 'FISHEYE': 'fisheye', 'THERMAL': 'thermal',
    };
    return typeMap[type?.toUpperCase()] || 'bullet';
  }

  async syncAllDevices(): Promise<{ total: number; success: number; fail: number }> {
    if (!this.configured) {
      console.log('大华平台未配置，跳过同步');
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
            const existing = db.prepare(
              'SELECT id FROM cameras WHERE platform_type = ? AND platform_id = ?'
            ).get('dahua', device.deviceId) as any;

            const cameraData = {
              code: `DH-${device.deviceId}`,
              name: device.name || '未命名',
              ip: device.ip || '',
              serial_no: device.serialNo || '',
              brand: 'Dahua',
              model: device.model || '',
              type: this.mapDeviceType(device.deviceType),
              status: device.onlineStatus === 1 ? 'normal' : 'offline',
              platform_type: 'dahua',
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
      ).run('dahua', 'import', totalAttempted, successCount, failCount,
        `同步完成，成功${successCount}条，失败${failCount}条`);

      return { total: totalAttempted, success: successCount, fail: failCount };
    } catch (err) {
      console.error('大华设备同步失败:', err);
      throw err;
    }
  }
}

export default new DahuaService();

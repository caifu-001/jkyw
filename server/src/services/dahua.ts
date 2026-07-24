import axios from 'axios';
import crypto from 'crypto';
import pool from '../config/database';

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

  // 大华OpenPlatform签名方式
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

  // 获取设备列表
  async getDeviceList(pageNo = 1, pageSize = 100) {
    const token = await this.getToken();
    const url = `${this.baseUrl}/api/device/list`;
    const res = await axios.get(url, {
      params: { pageNo, pageSize },
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 获取设备详情
  async getDeviceDetail(deviceId: string) {
    const token = await this.getToken();
    const url = `${this.baseUrl}/api/device/${deviceId}`;
    const res = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 获取设备RTSP流地址
  async getDeviceStream(deviceId: string) {
    const token = await this.getToken();
    const url = `${this.baseUrl}/api/device/${deviceId}/streams`;
    const res = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 获取设备在线状态
  async getDeviceOnlineStatus(deviceIds: string[]) {
    const token = await this.getToken();
    const url = `${this.baseUrl}/api/device/onlineStatus`;
    const res = await axios.post(url, { deviceIds }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  }

  // 同步全部设备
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
          let streamUrl = '';
          try { const stream = await this.getDeviceStream(device.deviceId); streamUrl = stream?.rtspUrl || ''; }
          catch { /* 流获取失败不影响同步 */ }

          const cameraData = {
            code: `DH-${device.deviceId}`,
            name: detail.name || device.name || '未命名',
            ip: detail.ip || device.ip || '',
            mac: detail.mac || '',
            serial_no: detail.serialNo || '',
            brand: 'Dahua',
            model: detail.model || '',
            type: this.mapDeviceType(detail.deviceType),
            status: detail.onlineStatus === 1 ? 'normal' : 'offline',
            department_id: null,
            manager_id: null,
            location: detail.position || '',
            longitude: detail.longitude || null,
            latitude: detail.latitude || null,
            resolution: detail.resolution || '',
            stream_url: streamUrl,
            qr_code_url: '',
            platform_type: 'dahua',
            platform_id: device.deviceId,
            install_date: null,
            warranty_start: null,
            warranty_end: null,
            remark: `大华平台同步 - ${detail.description || ''}`,
          };

          const [existing] = await pool.query(
            'SELECT id FROM cameras WHERE platform_type = ? AND platform_id = ?',
            ['dahua', device.deviceId]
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
          console.error(`同步大华设备 ${device.deviceId} 失败:`, err);
        }
      }

      await pool.query(
        `INSERT INTO sync_logs (platform, action, total_count, success_count, fail_count, detail)
         VALUES (?, ?, ?, ?, ?, ?)`,
        ['dahua', 'import', totalAttempted, successCount, failCount,
         `同步完成，成功${successCount}条，失败${failCount}条`]
      );

      return { total: totalAttempted, success: successCount, fail: failCount };
    } catch (err) {
      console.error('大华设备同步失败:', err);
      throw err;
    }
  }

  private mapDeviceType(type: string): string {
    const typeMap: Record<string, string> = {
      'IPC': 'bullet',
      'SPEEDDOME': 'dome',
      'PTZ': 'ptz',
      'NVR': 'other',
      'FISHEYE': 'fisheye',
      'THERMAL': 'thermal',
    };
    return typeMap[type?.toUpperCase()] || 'bullet';
  }
}

export default new DahuaService();

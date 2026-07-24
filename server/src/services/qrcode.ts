import QRCode from 'qrcode';
import path from 'path';
import fs from 'fs';

class QrCodeService {
  private baseUrl: string;
  private uploadDir: string;

  constructor() {
    this.baseUrl = process.env.QR_BASE_URL || 'http://localhost:5173/scan';
    this.uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads', 'qrcodes');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  // 摄像头二维码信息：包含完整详情
  buildCameraInfo(camera: any) {
    return {
      version: '1.0',
      type: 'camera',
      code: camera.code,
      name: camera.name,
      ip: camera.ip,
      mac: camera.mac,
      serial_no: camera.serial_no,
      brand: camera.brand,
      model: camera.model,
      status: camera.status,
      location: camera.location,
      longitude: camera.longitude,
      latitude: camera.latitude,
      department_name: camera.department_name || '',
      manager_name: camera.manager_name || '',
      warranty_start: camera.warranty_start,
      warranty_end: camera.warranty_end,
      install_date: camera.install_date,
    };
  }

  // 生成摄像头详情页URL（扫码跳转）
  generateUrl(camera: any): string {
    const params = new URLSearchParams({
      t: 'camera',
      code: camera.code,
    });
    return `${this.baseUrl}?${params.toString()}`;
  }

  // 生成二维码图片
  async generateImage(camera: any): Promise<string> {
    const url = this.generateUrl(camera);
    const fileName = `camera_${camera.code}_${Date.now()}.png`;
    const filePath = path.join(this.uploadDir, fileName);

    await QRCode.toFile(filePath, url, {
      width: 400,
      margin: 2,
      color: { dark: '#1a1a2e', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    });

    return `/uploads/qrcodes/${fileName}`;
  }

  // 批量生成二维码
  async batchGenerate(cameras: any[]): Promise<{ code: string; file: string }[]> {
    const results = [];
    for (const camera of cameras) {
      const file = await this.generateImage(camera);
      results.push({ code: camera.code, file });
    }
    return results;
  }
}

export default new QrCodeService();

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, Descriptions, Tag, Spin, Result } from 'antd';
import { cameraApi } from '@/services';
import { cameraStatusMap, cameraTypeMap } from '@/utils/constants';
import type { Camera } from '@/types';

// 扫码查看页面（无需登录，直接通过摄像头编号查看）
export default function CameraScan() {
  const [params] = useSearchParams();
  const code = params.get('code');
  const [camera, setCamera] = useState<Camera | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!code) {
      setLoading(false);
      return;
    }
    cameraApi.publicDetail(code)
      .then(res => setCamera(res.data.data))
      .catch(() => setCamera(null))
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;

  if (!code || !camera) {
    return (
      <Result status="warning" title="无法获取摄像头信息" subTitle="请扫描正确的二维码" />
    );
  }

  return (
    <div style={{ maxWidth: 600, margin: '24px auto', padding: '0 12px' }}>
      <Card title="📷 摄像头信息" extra={<Tag color={cameraStatusMap[camera.status]?.color}>{cameraStatusMap[camera.status]?.text}</Tag>}
        styles={{ body: { padding: '12px' } }}>
        <Descriptions bordered column={1} size="small">
          <Descriptions.Item label="编号">{camera.code}</Descriptions.Item>
          <Descriptions.Item label="名称">{camera.name}</Descriptions.Item>
          <Descriptions.Item label="IP地址">{camera.ip || '-'}</Descriptions.Item>
          <Descriptions.Item label="MAC地址">{camera.mac || '-'}</Descriptions.Item>
          <Descriptions.Item label="序列号">{camera.serial_no || '-'}</Descriptions.Item>
          <Descriptions.Item label="品牌">{camera.brand || '-'}</Descriptions.Item>
          <Descriptions.Item label="型号">{camera.model || '-'}</Descriptions.Item>
          <Descriptions.Item label="类型">{cameraTypeMap[camera.type] || camera.type}</Descriptions.Item>
          <Descriptions.Item label="所属部门">{camera.department_name || '-'}</Descriptions.Item>
          <Descriptions.Item label="管理人员">{camera.manager_name || '-'}</Descriptions.Item>
          <Descriptions.Item label="安装位置">{camera.location || '-'}</Descriptions.Item>
          <Descriptions.Item label="维保起止">
            {`${camera.warranty_start || '-'} ~ ${camera.warranty_end || '-'}`}
          </Descriptions.Item>
          <Descriptions.Item label="安装日期">{camera.install_date || '-'}</Descriptions.Item>
          <Descriptions.Item label="分辨率">{camera.resolution || '-'}</Descriptions.Item>
          <Descriptions.Item label="备注">{camera.remark || '-'}</Descriptions.Item>
        </Descriptions>
      </Card>
      <div style={{ textAlign: 'center', marginTop: 24, color: '#999', fontSize: 12 }}>
        监控运维管理平台 · 摄像头信息查询
      </div>
    </div>
  );
}

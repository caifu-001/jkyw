import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Tag, Button, Space, Spin, Image } from 'antd';
import { ArrowLeftOutlined, QrcodeOutlined } from '@ant-design/icons';
import { cameraApi } from '@/services';
import { cameraStatusMap, cameraTypeMap } from '@/utils/constants';
import type { Camera } from '@/types';

export default function CameraDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [camera, setCamera] = useState<Camera | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cameraApi.detail(Number(id)).then(res => setCamera(res.data.data)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  if (!camera) return <div>摄像头不存在</div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <Space wrap size={8}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/cameras')}>返回</Button>
          <h2 style={{ fontSize: 'clamp(16px, 2.5vw, 20px)' }}>{camera.name}</h2>
          <Tag color={cameraStatusMap[camera.status]?.color}>{cameraStatusMap[camera.status]?.text}</Tag>
        </Space>
        <Space wrap size={8}>
          <Button icon={<QrcodeOutlined />} onClick={() => cameraApi.generateQrCode(camera.id)}>生成二维码</Button>
          <Button type="primary" onClick={() => navigate(`/work-orders?camera_id=${camera.id}`)}>查看工单</Button>
        </Space>
      </div>

      <Card title="基本信息" style={{ marginBottom: 16 }}>
        <Descriptions bordered column={{ xs: 1, sm: 2, md: 3 }} size="small">
          <Descriptions.Item label="编号">{camera.code}</Descriptions.Item>
          <Descriptions.Item label="名称">{camera.name}</Descriptions.Item>
          <Descriptions.Item label="IP地址">{camera.ip || '-'}</Descriptions.Item>
          <Descriptions.Item label="MAC">{camera.mac || '-'}</Descriptions.Item>
          <Descriptions.Item label="序列号">{camera.serial_no || '-'}</Descriptions.Item>
          <Descriptions.Item label="品牌">{camera.brand || '-'}</Descriptions.Item>
          <Descriptions.Item label="型号">{camera.model || '-'}</Descriptions.Item>
          <Descriptions.Item label="类型">{cameraTypeMap[camera.type] || camera.type}</Descriptions.Item>
          <Descriptions.Item label="分辨率">{camera.resolution || '-'}</Descriptions.Item>
          <Descriptions.Item label="安装日期">{camera.install_date || '-'}</Descriptions.Item>
          <Descriptions.Item label="维保开始">{camera.warranty_start || '-'}</Descriptions.Item>
          <Descriptions.Item label="维保结束">{camera.warranty_end || '-'}</Descriptions.Item>
          <Descriptions.Item label="流地址" span={2}>{camera.stream_url || '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="归属信息" style={{ marginBottom: 16 }}>
        <Descriptions bordered column={{ xs: 1, sm: 2, md: 3 }} size="small">
          <Descriptions.Item label="所属部门">{camera.department_name || '-'}</Descriptions.Item>
          <Descriptions.Item label="管理人员">{camera.manager_name || '-'}</Descriptions.Item>
          <Descriptions.Item label="安装位置">{camera.location || '-'}</Descriptions.Item>
          <Descriptions.Item label="经度">{camera.longitude ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="纬度">{camera.latitude ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="平台来源">{camera.platform_type || '手动'}</Descriptions.Item>
        </Descriptions>
      </Card>

      {camera.qr_code_url && (
        <Card title="二维码" style={{ marginBottom: 16 }}>
          <Image src={camera.qr_code_url} width={200} />
        </Card>
      )}

      <Card title="备注">
        <p style={{ color: '#666' }}>{camera.remark || '无'}</p>
      </Card>
    </div>
  );
}

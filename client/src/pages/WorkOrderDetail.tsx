import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, Descriptions, Tag, Button, Space, Spin, Steps, Image, message, Modal, Input, Row, Col } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { workOrderApi, userApi } from '@/services';
import { orderStatusMap, faultTypeMap, faultLevelMap } from '@/utils/constants';
import { useAuthStore } from '@/store/auth';
import type { WorkOrder } from '@/types';

export default function WorkOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);
  const role = user?.role;
  const isAdmin = role === 'admin';
  const isRepair = role === 'repair';

  const [order, setOrder] = useState<WorkOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [repairers, setRepairers] = useState<any[]>([]);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);
  const [repairDesc, setRepairDesc] = useState('');

  useEffect(() => {
    workOrderApi.detail(Number(id)).then(res => setOrder(res.data.data)).finally(() => setLoading(false));
    if (isAdmin) userApi.repairers().then(res => setRepairers(res.data.data || []));
  }, [id]);

  const refresh = () => {
    workOrderApi.detail(Number(id)).then(res => setOrder(res.data.data));
  };

  const handleAssign = async (repairerId: number) => {
    await workOrderApi.assign(Number(id), repairerId);
    message.success('派单成功');
    setAssignModalOpen(false);
    refresh();
  };

  const handleStartRepair = async () => {
    await workOrderApi.startRepair(Number(id));
    message.success('已开始维修');
    refresh();
  };

  const handleComplete = async () => {
    await workOrderApi.completeRepair(Number(id), { repair_desc: repairDesc, repair_photos: [] });
    message.success('维修完成，待确认');
    setCompleteModalOpen(false);
    refresh();
  };

  const handleConfirm = async () => {
    await workOrderApi.confirm(Number(id));
    message.success('已确认完成');
    refresh();
  };

  const handleClose = async () => {
    await workOrderApi.close(Number(id));
    message.success('工单已关闭');
    refresh();
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  if (!order) return <div>工单不存在</div>;

  const statusStep = ['pending','assigned','repairing','done','confirmed'].indexOf(order.status);
  const stepCurrent = statusStep >= 0 ? statusStep : 4;

  return (
    <div className="page-container">
      <div className="page-header">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/work-orders')}>返回</Button>
          <h2>工单 {order.order_no}</h2>
          <Tag color={orderStatusMap[order.status]?.color}>{orderStatusMap[order.status]?.text}</Tag>
        </Space>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Steps current={stepCurrent} size="small" style={{ marginBottom: 24 }}
          items={[
            { title: '待派单' }, { title: '已派单' }, { title: '维修中' }, { title: '已完成' }, { title: '已确认' },
          ]} />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="故障信息" style={{ marginBottom: 16 }}>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="工单号">{order.order_no}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={orderStatusMap[order.status]?.color}>{orderStatusMap[order.status]?.text}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="摄像头">{order.camera_name} ({order.camera_code})</Descriptions.Item>
              <Descriptions.Item label="位置">{order.camera_location || '-'}</Descriptions.Item>
              <Descriptions.Item label="故障类型">{faultTypeMap[order.fault_type]}</Descriptions.Item>
              <Descriptions.Item label="严重级别">
                <Tag color={faultLevelMap[order.fault_level]?.color}>{faultLevelMap[order.fault_level]?.text}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="上报人">{order.reporter_name}</Descriptions.Item>
              <Descriptions.Item label="维修人员">{order.assignee_name || '-'}</Descriptions.Item>
              <Descriptions.Item label="上报时间">{new Date(order.reported_at).toLocaleString()}</Descriptions.Item>
              <Descriptions.Item label="派单时间">{order.assigned_at ? new Date(order.assigned_at).toLocaleString() : '-'}</Descriptions.Item>
              <Descriptions.Item label="维修时间">{order.repaired_at ? new Date(order.repaired_at).toLocaleString() : '-'}</Descriptions.Item>
              <Descriptions.Item label="确认时间">{order.confirmed_at ? new Date(order.confirmed_at).toLocaleString() : '-'}</Descriptions.Item>
              <Descriptions.Item label="故障描述" span={2}>{order.fault_desc}</Descriptions.Item>
              {order.repair_desc && <Descriptions.Item label="维修描述" span={2}>{order.repair_desc}</Descriptions.Item>}
            </Descriptions>
          </Card>

          {order.photo_urls?.length > 0 && (
            <Card title="故障照片" style={{ marginBottom: 16 }}>
              <Image.PreviewGroup>
                {order.photo_urls.map((url, i) => <Image key={i} src={url} width={150} style={{ marginRight: 8 }} />)}
              </Image.PreviewGroup>
            </Card>
          )}
        </Col>

        <Col xs={24} lg={10}>
          <Card title="操作">
            <Space direction="vertical" style={{ width: '100%' }} size={12}>
              {isAdmin && order.status === 'pending' && (
                <Button type="primary" block onClick={() => setAssignModalOpen(true)}>派单</Button>
              )}
              {(isRepair || isAdmin) && order.status === 'assigned' && (
                <Button type="primary" block onClick={handleStartRepair}>开始维修</Button>
              )}
              {(isRepair || isAdmin) && order.status === 'repairing' && (
                <Button type="primary" block onClick={() => setCompleteModalOpen(true)}>维修完成</Button>
              )}
              {['admin','inspector','owner'].includes(role || '') && order.status === 'done' && (
                <Button type="primary" block onClick={handleConfirm}>确认完成</Button>
              )}
              {isAdmin && !['closed'].includes(order.status) && (
                <Button block danger onClick={handleClose}>关闭工单</Button>
              )}
            </Space>
          </Card>
        </Col>
      </Row>

      {/* 派单弹窗 */}
      <Modal title="选择维修人员" open={assignModalOpen} onCancel={() => setAssignModalOpen(false)} footer={null}>
        <Space direction="vertical" style={{ width: '100%' }}>
          {repairers.map((r: any) => (
            <Button key={r.id} block onClick={() => handleAssign(r.id)}>
              {r.real_name} - {r.phone}
            </Button>
          ))}
        </Space>
      </Modal>

      {/* 维修完成弹窗 */}
      <Modal title="维修完成" open={completeModalOpen}
        onOk={handleComplete} onCancel={() => setCompleteModalOpen(false)}>
        <Input.TextArea rows={4} value={repairDesc} onChange={e => setRepairDesc(e.target.value)}
          placeholder="请填写维修描述..." />
      </Modal>
    </div>
  );
}

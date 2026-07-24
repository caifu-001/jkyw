import { useEffect, useState, useCallback } from 'react';
import { Table, Button, Space, Tag, Select, Row, Col, Modal, Form, Input, message, Popconfirm, Upload } from 'antd';
import { PlusOutlined, EyeOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { workOrderApi, userApi } from '@/services';
import { orderStatusMap, faultTypeMap, faultLevelMap } from '@/utils/constants';
import { useAuthStore } from '@/store/auth';
import type { WorkOrder } from '@/types';

export default function WorkOrderList() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const user = useAuthStore(s => s.user);
  const role = user?.role;
  const isAdmin = role === 'admin';
  const isRepair = role === 'repair';

  const [data, setData] = useState<WorkOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [statusFilter, setStatusFilter] = useState(params.get('camera_id') ? undefined : '');
  const [repairers, setRepairers] = useState<any[]>([]);

  // 新建工单弹窗
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();

  // 派单弹窗
  const [assignModal, setAssignModal] = useState(false);
  const [assigningId, setAssigningId] = useState<number>(0);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const p: any = { page, pageSize, status: statusFilter || undefined };
      if (params.get('camera_id')) p.camera_id = Number(params.get('camera_id'));
      if (isRepair) p.assigned_to = user?.id;
      const res = await workOrderApi.list(p);
      setData(res.data.data.list);
      setTotal(res.data.data.total);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, statusFilter, params, isRepair, user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (isAdmin) userApi.repairers().then(res => setRepairers(res.data.data || []));
  }, []);

  const handleCreate = async () => {
    const values = await form.validateFields();
    await workOrderApi.create({ ...values, camera_id: Number(params.get('camera_id')) || values.camera_id });
    message.success('工单已创建');
    setModalVisible(false);
    fetchData();
  };

  const handleAssignClick = (id: number) => {
    setAssigningId(id);
    setAssignModal(true);
  };

  const columns: ColumnsType<WorkOrder> = [
    { title: '工单号', dataIndex: 'order_no', width: 160, fixed: 'left' },
    { title: '摄像头', dataIndex: 'camera_name', ellipsis: true, width: 150 },
    { title: '故障类型', dataIndex: 'fault_type', width: 100,
      render: (v: string) => faultTypeMap[v] || v },
    { title: '级别', dataIndex: 'fault_level', width: 80,
      render: (v: string) => <Tag color={faultLevelMap[v]?.color}>{faultLevelMap[v]?.text}</Tag> },
    { title: '状态', dataIndex: 'status', width: 100,
      render: (v: string) => <Tag color={orderStatusMap[v]?.color}>{orderStatusMap[v]?.text}</Tag> },
    { title: '上报人', dataIndex: 'reporter_name', width: 100 },
    { title: '维修人员', dataIndex: 'assignee_name', width: 100, render: v => v || '-' },
    { title: '上报时间', dataIndex: 'reported_at', width: 170,
      render: (v: string) => new Date(v).toLocaleString() },
    { title: '操作', key: 'action', width: 200, fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />}
            onClick={() => navigate(`/work-orders/${record.id}`)}>详情</Button>
          {isAdmin && record.status === 'pending' && (
            <Button type="link" size="small" onClick={() => handleAssignClick(record.id)}>派单</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>🔧 工单管理</h2>
        <Space wrap size={8}>
          <Select placeholder="状态" allowClear style={{ width: 120 }}
            value={statusFilter} onChange={v => { setStatusFilter(v || ''); setPage(1); }}
            options={Object.entries(orderStatusMap).map(([k, v]) => ({ value: k, label: v.text }))} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalVisible(true)}>故障上报</Button>
        </Space>
      </div>

      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        scroll={{ x: 1300 }}
        pagination={{ current: page, pageSize, total, onChange: (p, ps) => { setPage(p); setPageSize(ps); }, showTotal: t => `共 ${t} 条` }}
        onRow={r => ({ onDoubleClick: () => navigate(`/work-orders/${r.id}`) })} />

      <Modal title="选择维修人员" open={assignModal} onCancel={() => setAssignModal(false)} footer={null} width={300}>
        <Space direction="vertical" style={{ width: '100%' }} size={8}>
          {repairers.map((r: any) => (
            <Button key={r.id} block onClick={async () => {
              await workOrderApi.assign(assigningId, r.id);
              message.success('派单成功');
              setAssignModal(false);
              fetchData();
            }}>{r.real_name} - {r.phone}</Button>
          ))}
        </Space>
      </Modal>

      <Modal title="故障上报" open={modalVisible} onOk={handleCreate} onCancel={() => setModalVisible(false)} width={500} destroyOnClose>
        <Form form={form} layout="vertical">
          {!params.get('camera_id') && (
            <Form.Item name="camera_id" label="摄像头ID" rules={[{ required: true }]}><Input /></Form.Item>
          )}
          <Form.Item name="fault_type" label="故障类型" rules={[{ required: true }]}>
            <Select options={Object.entries(faultTypeMap).map(([k, v]) => ({ value: k, label: v }))} />
          </Form.Item>
          <Form.Item name="fault_level" label="严重级别" initialValue="minor">
            <Select options={Object.entries(faultLevelMap).map(([k, v]) => ({ value: k, label: v.text }))} />
          </Form.Item>
          <Form.Item name="fault_desc" label="故障描述" rules={[{ required: true }]}>
            <Input.TextArea rows={3} placeholder="请详细描述故障现象..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

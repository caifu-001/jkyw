import { useEffect, useState, useCallback } from 'react';
import { Table, Button, Space, Tag, Input, Select, Row, Col, Modal, Form, message, Descriptions, Popconfirm, Upload } from 'antd';
import { PlusOutlined, SearchOutlined, SyncOutlined, QrcodeOutlined, ExportOutlined, ImportOutlined, EyeOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useNavigate } from 'react-router-dom';
import { cameraApi } from '@/services';
import { cameraStatusMap, cameraTypeMap } from '@/utils/constants';
import type { Camera } from '@/types';
import { useAuthStore } from '@/store/auth';
import * as XLSX from 'xlsx';

export default function CameraList() {
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user);
  const isAdmin = user?.role === 'admin';

  const [data, setData] = useState<Camera[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [keyword, setKeyword] = useState('');

  // 新增/编辑弹窗
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCamera, setEditingCamera] = useState<Camera | null>(null);
  const [form] = Form.useForm();

  // 详情弹窗
  const [detailVisible, setDetailVisible] = useState(false);
  const [detailCamera, setDetailCamera] = useState<Camera | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await cameraApi.list({ page, pageSize, ...filters, keyword });
      setData(res.data.data.list);
      setTotal(res.data.data.total);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, filters, keyword]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSync = async (platform: 'hikvision' | 'dahua') => {
    try {
      const fn = platform === 'hikvision' ? cameraApi.syncHikvision : cameraApi.syncDahua;
      await fn();
      message.success(`${platform === 'hikvision' ? '海康' : '大华'}设备同步完成`);
      fetchData();
    } catch { /* handled */ }
  };

  const handleEdit = (record?: Camera) => {
    setEditingCamera(record || null);
    if (record) form.setFieldsValue(record);
    else form.resetFields();
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    try {
      if (editingCamera) {
        await cameraApi.update(editingCamera.id, values);
        message.success('更新成功');
      } else {
        await cameraApi.create(values);
        message.success('新增成功');
      }
      setModalVisible(false);
      fetchData();
    } catch { /* handled */ }
  };

  const handleDelete = async (id: number) => {
    await cameraApi.delete(id);
    message.success('删除成功');
    fetchData();
  };

  const handleBatchQrCode = async () => {
    const ids = data.map(d => d.id);
    await cameraApi.batchQrCode(ids);
    message.success('二维码批量生成完成');
    fetchData();
  };

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(d => ({
      编号: d.code, 名称: d.name, IP: d.ip, MAC: d.mac,
      序列号: d.serial_no, 品牌: d.brand, 型号: d.model,
      状态: cameraStatusMap[d.status]?.text, 位置: d.location,
      部门: d.department_name, 管理人员: d.manager_name,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '摄像头列表');
    XLSX.writeFile(wb, `摄像头列表_${new Date().toISOString().slice(0,10)}.xlsx`);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls';
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = async (ev: any) => {
        const wb = XLSX.read(ev.target.result, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws);
        await cameraApi.batchImport(rows);
        message.success('导入完成');
        fetchData();
      };
      reader.readAsArrayBuffer(file);
    };
    input.click();
  };

  const columns: ColumnsType<Camera> = [
    { title: '编号', dataIndex: 'code', width: 120, fixed: 'left' },
    { title: '名称', dataIndex: 'name', ellipsis: true, width: 160 },
    { title: 'IP', dataIndex: 'ip', width: 130 },
    { title: '品牌', dataIndex: 'brand', width: 90 },
    { title: '类型', dataIndex: 'type', width: 80, render: (v: string) => cameraTypeMap[v] || v },
    { title: '状态', dataIndex: 'status', width: 80,
      render: (v: string) => <Tag color={cameraStatusMap[v]?.color}>{cameraStatusMap[v]?.text}</Tag> },
    { title: '位置', dataIndex: 'location', ellipsis: true, width: 160 },
    { title: '部门', dataIndex: 'department_name', width: 100 },
    { title: '管理人员', dataIndex: 'manager_name', width: 100 },
    { title: '操作', key: 'action', width: 220, fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EyeOutlined />}
            onClick={() => { setDetailCamera(record); setDetailVisible(true); }}>详情</Button>
          {isAdmin && (
            <>
              <Button type="link" size="small" icon={<QrcodeOutlined />}
                onClick={() => cameraApi.generateQrCode(record.id).then(() => fetchData())}>二维码</Button>
              <Button type="link" size="small" onClick={() => handleEdit(record)}>编辑</Button>
              <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
                <Button type="link" size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>📷 摄像头管理</h2>
        <Space>
          <Input.Search placeholder="搜索编号/名称/IP..."
            value={keyword} onChange={e => setKeyword(e.target.value)}
            onSearch={() => { setPage(1); fetchData(); }}
            style={{ width: 260 }} enterButton />
          {isAdmin && (
            <>
              <Button icon={<ImportOutlined />} onClick={handleImport}>导入Excel</Button>
              <Button icon={<ExportOutlined />} onClick={handleExport}>导出</Button>
              <Button icon={<QrcodeOutlined />} onClick={handleBatchQrCode}>批量二维码</Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => handleEdit()}>新增</Button>
            </>
          )}
        </Space>
      </div>

      <Row gutter={[12, 8]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6} md="auto"><Select placeholder="状态" allowClear style={{ width: '100%' }}
          onChange={v => { setFilters({ ...filters, status: v }); setPage(1); }}
          options={Object.entries(cameraStatusMap).map(([k, v]) => ({ value: k, label: v.text }))} /></Col>
        <Col xs={12} sm={6} md="auto"><Select placeholder="品牌" allowClear style={{ width: '100%' }}
          onChange={v => { setFilters({ ...filters, brand: v }); setPage(1); }}
          options={['Hikvision','Dahua','Uniview','other'].map(b => ({ value: b, label: b }))} /></Col>
        {isAdmin && <Col><Button icon={<SyncOutlined />} onClick={() => handleSync('hikvision')}>同步海康</Button></Col>}
        {isAdmin && <Col><Button icon={<SyncOutlined />} onClick={() => handleSync('dahua')}>同步大华</Button></Col>}
      </Row>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={data}
        loading={loading}
        scroll={{ x: 1400 }}
        pagination={{ current: page, pageSize, total, onChange: (p, ps) => { setPage(p); setPageSize(ps); }, showSizeChanger: true, showTotal: t => `共 ${t} 条` }}
        onRow={r => ({ onDoubleClick: () => navigate(`/cameras/${r.id}`) })}
      />

      {/* 编辑弹窗 */}
      <Modal title={editingCamera ? '编辑摄像头' : '新增摄像头'} open={modalVisible}
        onOk={handleSave} onCancel={() => setModalVisible(false)} width={700} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={[12, 0]}>
            <Col xs={24} sm={12}><Form.Item name="code" label="编号" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="name" label="名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="ip" label="IP"><Input /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="mac" label="MAC"><Input /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="serial_no" label="序列号"><Input /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="brand" label="品牌"><Input /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="model" label="型号"><Input /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="type" label="类型">
              <Select options={Object.entries(cameraTypeMap).map(([k,v]) => ({value:k,label:v}))} /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="status" label="状态">
              <Select options={Object.entries(cameraStatusMap).map(([k,v]) => ({value:k,label:v.text}))} /></Form.Item></Col>
            <Col xs={12} sm={8}><Form.Item name="resolution" label="分辨率"><Input /></Form.Item></Col>
            <Col xs={24} sm={8}><Form.Item name="stream_url" label="流地址"><Input /></Form.Item></Col>
            <Col xs={24}><Form.Item name="location" label="安装位置"><Input /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="install_date" label="安装日期"><Input placeholder="YYYY-MM-DD" /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="warranty_start" label="维保开始"><Input placeholder="YYYY-MM-DD" /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="warranty_end" label="维保结束"><Input placeholder="YYYY-MM-DD" /></Form.Item></Col>
            <Col xs={24}><Form.Item name="remark" label="备注"><Input.TextArea rows={2} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>

      {/* 详情弹窗 */}
      <Modal title="摄像头详情" open={detailVisible} onCancel={() => setDetailVisible(false)}
        footer={null} width={720}>
        {detailCamera && (
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="编号">{detailCamera.code}</Descriptions.Item>
            <Descriptions.Item label="名称">{detailCamera.name}</Descriptions.Item>
            <Descriptions.Item label="IP">{detailCamera.ip}</Descriptions.Item>
            <Descriptions.Item label="MAC">{detailCamera.mac}</Descriptions.Item>
            <Descriptions.Item label="序列号">{detailCamera.serial_no}</Descriptions.Item>
            <Descriptions.Item label="品牌">{detailCamera.brand}</Descriptions.Item>
            <Descriptions.Item label="型号">{detailCamera.model}</Descriptions.Item>
            <Descriptions.Item label="类型">{cameraTypeMap[detailCamera.type]}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={cameraStatusMap[detailCamera.status]?.color}>{cameraStatusMap[detailCamera.status]?.text}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="分辨率">{detailCamera.resolution}</Descriptions.Item>
            <Descriptions.Item label="位置" span={2}>{detailCamera.location}</Descriptions.Item>
            <Descriptions.Item label="经度">{detailCamera.longitude ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="纬度">{detailCamera.latitude ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="安装日期">{detailCamera.install_date ?? '-'}</Descriptions.Item>
            <Descriptions.Item label="维保起止">{`${detailCamera.warranty_start || '-'} ~ ${detailCamera.warranty_end || '-'}`}</Descriptions.Item>
            <Descriptions.Item label="部门">{detailCamera.department_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="管理人员">{detailCamera.manager_name || '-'}</Descriptions.Item>
            <Descriptions.Item label="平台来源">{detailCamera.platform_type || '手动'}</Descriptions.Item>
            <Descriptions.Item label="流地址">{detailCamera.stream_url || '-'}</Descriptions.Item>
            {detailCamera.qr_code_url && (
              <Descriptions.Item label="二维码">
                <img src={detailCamera.qr_code_url} alt="二维码" width={100} />
              </Descriptions.Item>
            )}
            <Descriptions.Item label="备注" span={2}>{detailCamera.remark || '-'}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

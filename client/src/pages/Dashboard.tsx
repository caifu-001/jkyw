import { useEffect, useState } from 'react';
import { Card, Row, Col, Table, Tag, Spin } from 'antd';
import {
  VideoCameraOutlined, CheckCircleOutlined, ExclamationCircleOutlined,
  WifiOutlined, ToolOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import { cameraApi, workOrderApi } from '@/services';
import type { CameraStats, OrderStats } from '@/types';

export default function Dashboard() {
  const navigate = useNavigate();
  const [cameraStats, setCameraStats] = useState<CameraStats | null>(null);
  const [orderStats, setOrderStats] = useState<OrderStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      cameraApi.stats(),
      workOrderApi.stats(),
      workOrderApi.list({ pageSize: 10 }),
    ]).then(([cRes, oRes, woRes]) => {
      setCameraStats(cRes.data.data);
      setOrderStats(oRes.data.data);
      setRecentOrders(woRes.data.data.list || []);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;

  const statusDistOption = {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      label: { show: false },
      data: [
        { value: cameraStats?.normal_count || 0, name: '正常', itemStyle: { color: '#52c41a' } },
        { value: cameraStats?.fault_count || 0, name: '故障', itemStyle: { color: '#ff4d4f' } },
        { value: cameraStats?.offline_count || 0, name: '离线', itemStyle: { color: '#faad14' } },
        { value: cameraStats?.scrapped_count || 0, name: '报废', itemStyle: { color: '#d9d9d9' } },
      ].filter(d => d.value > 0),
    }],
  };

  const brandOption = {
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: ['海康','大华','宇视','天地伟业','其他'] },
    yAxis: { type: 'value' },
    series: [{ type: 'bar', data: [65, 42, 15, 8, 5], itemStyle: { borderRadius: [4,4,0,0] } }],
  };

  const cols = [
    { title: '工单号', dataIndex: 'order_no', width: 160 },
    { title: '摄像头', dataIndex: 'camera_name', ellipsis: true },
    { title: '故障类型', dataIndex: 'fault_type', width: 100 },
    { title: '状态', dataIndex: 'status', width: 100,
      render: (s: string) => <Tag>{s}</Tag> },
    { title: '上报人', dataIndex: 'reporter_name', width: 100 },
    { title: '时间', dataIndex: 'created_at', width: 170,
      render: (v: string) => new Date(v).toLocaleString() },
  ];

  return (
    <div>
      <div className="stat-cards">
        <div className="stat-card" onClick={() => navigate('/cameras')}>
          <VideoCameraOutlined className="stat-icon" style={{ color: '#1677ff' }} />
          <div className="stat-info"><h3>{cameraStats?.total || 0}</h3><span>摄像头总数</span></div>
        </div>
        <div className="stat-card" onClick={() => navigate('/cameras?status=normal')}>
          <CheckCircleOutlined className="stat-icon" style={{ color: '#52c41a' }} />
          <div className="stat-info"><h3>{cameraStats?.normal_count || 0}</h3><span>正常运行</span></div>
        </div>
        <div className="stat-card" onClick={() => navigate('/cameras?status=fault')}>
          <ExclamationCircleOutlined className="stat-icon" style={{ color: '#ff4d4f' }} />
          <div className="stat-info"><h3>{cameraStats?.fault_count || 0}</h3><span>故障设备</span></div>
        </div>
        <div className="stat-card" onClick={() => navigate('/cameras?status=offline')}>
          <WifiOutlined className="stat-icon" style={{ color: '#faad14' }} />
          <div className="stat-info"><h3>{cameraStats?.offline_count || 0}</h3><span>离线设备</span></div>
        </div>
        <div className="stat-card" onClick={() => navigate('/work-orders')}>
          <ToolOutlined className="stat-icon" style={{ color: '#722ed1' }} />
          <div className="stat-info"><h3>{orderStats?.total || 0}</h3><span>工单总数</span></div>
        </div>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="摄像头状态分布">
            <ReactECharts option={statusDistOption} style={{ height: 280 }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="品牌分布（示例数据）">
            <ReactECharts option={brandOption} style={{ height: 280 }} />
          </Card>
        </Col>
      </Row>

      <Card title="最近工单">
        <Table
          rowKey="id"
          dataSource={recentOrders}
          columns={cols}
          size="small"
          pagination={false}
          onRow={r => ({ onClick: () => navigate(`/work-orders/${r.id}`), style: { cursor: 'pointer' } })}
        />
      </Card>
    </div>
  );
}

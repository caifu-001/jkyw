import { useEffect, useState, useCallback } from 'react';
import { Table, Button, Space, Tag, Modal, Form, Input, Select, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { userApi } from '@/services';
import { roleMap } from '@/utils/constants';
import { useAuthStore } from '@/store/auth';
import type { User } from '@/types';

export default function UserList() {
  const currentUser = useAuthStore(s => s.user);
  const [data, setData] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userApi.list({ page, pageSize: 20 });
      setData(res.data.data.list);
      setTotal(res.data.data.total);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleEdit = (record?: User) => {
    setEditingUser(record || null);
    if (record) form.setFieldsValue({ ...record, password: undefined });
    else form.resetFields();
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editingUser) {
      await userApi.update(editingUser.id, values);
      message.success('更新成功');
    } else {
      await userApi.create(values);
      message.success('创建成功');
    }
    setModalVisible(false);
    fetchData();
  };

  const handleDelete = async (id: number) => {
    await userApi.delete(id);
    message.success('删除成功');
    fetchData();
  };

  const columns: ColumnsType<User> = [
    { title: '用户名', dataIndex: 'username', width: 120 },
    { title: '姓名', dataIndex: 'real_name', width: 100 },
    { title: '角色', dataIndex: 'role', width: 100,
      render: (v: string) => <Tag>{roleMap[v] || v}</Tag> },
    { title: '手机', dataIndex: 'phone', width: 130 },
    { title: '邮箱', dataIndex: 'email', width: 180 },
    { title: '部门', dataIndex: 'department_name', width: 120, render: v => v || '-' },
    { title: '状态', dataIndex: 'status', width: 80,
      render: (v: number) => <Tag color={v ? 'green' : 'red'}>{v ? '正常' : '禁用'}</Tag> },
    { title: '创建时间', dataIndex: 'created_at', width: 170,
      render: (v: string) => new Date(v).toLocaleString() },
    { title: '操作', key: 'action', width: 160, fixed: 'right',
      render: (_, record) => (
        currentUser?.role === 'admin' && (
          <Space>
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
            <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Space>
        )
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>👥 用户管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleEdit()}>新增用户</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={data} loading={loading}
        scroll={{ x: 1000 }}
        pagination={{ current: page, total, onChange: setPage, showTotal: t => `共 ${t} 条` }} />

      <Modal title={editingUser ? '编辑用户' : '新增用户'} open={modalVisible}
        onOk={handleSave} onCancel={() => setModalVisible(false)} width={520} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
            <Input disabled={!!editingUser} />
          </Form.Item>
          <Form.Item name="real_name" label="姓名" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="password" label={editingUser ? '新密码（留空不修改）' : '密码'}>
            <Input.Password placeholder={editingUser ? '留空则不修改密码' : '默认密码123456'} />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select options={Object.entries(roleMap).map(([k, v]) => ({ value: k, label: v }))} />
          </Form.Item>
          <Form.Item name="phone" label="手机"><Input /></Form.Item>
          <Form.Item name="email" label="邮箱"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

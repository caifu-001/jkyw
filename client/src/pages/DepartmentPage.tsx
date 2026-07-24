import { useEffect, useState } from 'react';
import { Table, Button, Space, Modal, Form, Input, message, Popconfirm, TreeSelect } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { departmentApi } from '@/services';
import type { Department } from '@/types';

export default function DepartmentPage() {
  const [list, setList] = useState<Department[]>([]);
  const [treeData, setTreeData] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const [lRes, tRes] = await Promise.all([departmentApi.list(), departmentApi.tree()]);
    setList(lRes.data.data || []);
    setTreeData(tRes.data.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleEdit = (record?: Department) => {
    setEditing(record || null);
    form.setFieldsValue(record || {});
    setModalVisible(true);
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    if (editing) {
      await departmentApi.update(editing.id, values);
      message.success('更新成功');
    } else {
      await departmentApi.create(values);
      message.success('创建成功');
    }
    setModalVisible(false);
    fetchData();
  };

  const handleDelete = async (id: number) => {
    await departmentApi.delete(id);
    message.success('删除成功');
    fetchData();
  };

  // 把树结构拍平成 Select options
  const toTreeOptions = (nodes: Department[]): any[] =>
    nodes.map(n => ({
      value: n.id,
      title: n.name,
      children: n.children?.length ? toTreeOptions(n.children) : undefined,
    }));

  const columns = [
    { title: '部门名称', dataIndex: 'name', width: 200 },
    { title: '负责人', dataIndex: 'manager', width: 120, render: (v: string) => v || '-' },
    { title: '联系电话', dataIndex: 'phone', width: 140, render: (v: string) => v || '-' },
    { title: '操作', key: 'action', width: 160,
      render: (_: any, record: Department) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>🏢 部门管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleEdit()}>新增部门</Button>
      </div>
      <Table rowKey="id" columns={columns} dataSource={list} loading={loading} pagination={false} />

      <Modal title={editing ? '编辑部门' : '新增部门'} open={modalVisible}
        onOk={handleSave} onCancel={() => setModalVisible(false)} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="部门名称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="parent_id" label="上级部门">
            <TreeSelect treeData={toTreeOptions(treeData)} placeholder="选择上级部门（可选）" allowClear />
          </Form.Item>
          <Form.Item name="manager" label="负责人"><Input /></Form.Item>
          <Form.Item name="phone" label="联系电话"><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

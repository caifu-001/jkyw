import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Space, Badge } from 'antd';
import {
  DashboardOutlined, VideoCameraOutlined, ToolOutlined,
  UserOutlined, ApartmentOutlined, EnvironmentOutlined,
  LogoutOutlined, KeyOutlined, BellOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/auth';
import { roleMap } from '@/utils/constants';
import { useState } from 'react';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '仪表盘' },
  { key: '/cameras', icon: <VideoCameraOutlined />, label: '摄像头管理' },
  { key: '/work-orders', icon: <ToolOutlined />, label: '工单管理' },
  { key: '/gis', icon: <EnvironmentOutlined />, label: 'GIS地图' },
  { key: '/departments', icon: <ApartmentOutlined />, label: '部门管理', roles: ['admin'] },
  { key: '/users', icon: <UserOutlined />, label: '用户管理', roles: ['admin'] },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  const filteredMenus = menuItems.filter(item =>
    !item.roles || (user && item.roles.includes(user.role))
  );

  const selectedKey = '/' + (location.pathname.split('/')[1] || '');

  const userMenu = {
    items: [
      { key: 'role', label: `角色: ${roleMap[user?.role || ''] || user?.role}`, disabled: true },
      { type: 'divider' as const },
      { key: 'password', icon: <KeyOutlined />, label: '修改密码' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === 'logout') logout();
    },
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        style={{ position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 10 }}
      >
        <div style={{
          height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontWeight: 700, fontSize: collapsed ? 16 : 18, borderBottom: '1px solid rgba(255,255,255,.1)'
        }}>
          {collapsed ? '📹' : '📹 监控运维平台'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={filteredMenus}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'all .2s' }}>
        <Header style={{
          background: '#fff', padding: '0 24px', display: 'flex',
          justifyContent: 'flex-end', alignItems: 'center', borderBottom: '1px solid #f0f0f0'
        }}>
          <Space size={24}>
            <Badge count={0} size="small">
              <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} />
            </Badge>
            <Dropdown menu={userMenu} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: '#1677ff' }} />
                <span>{user?.real_name || user?.username}</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ padding: 24, background: '#f5f5f5' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

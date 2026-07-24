import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Space, Badge, Drawer, Button, Typography } from 'antd';
import {
  DashboardOutlined, VideoCameraOutlined, ToolOutlined,
  UserOutlined, ApartmentOutlined, EnvironmentOutlined,
  LogoutOutlined, KeyOutlined, BellOutlined, MenuOutlined,
  ScanOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '@/store/auth';
import { roleMap } from '@/utils/constants';
import { useState, useEffect } from 'react';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '仪表盘' },
  { key: '/cameras', icon: <VideoCameraOutlined />, label: '摄像头管理' },
  { key: '/work-orders', icon: <ToolOutlined />, label: '工单管理' },
  { key: '/gis', icon: <EnvironmentOutlined />, label: 'GIS地图' },
  { key: '/scanner', icon: <ScanOutlined />, label: '扫码识别' },
  { key: '/departments', icon: <ApartmentOutlined />, label: '部门管理', roles: ['admin'] },
  { key: '/users', icon: <UserOutlined />, label: '用户管理', roles: ['admin'] },
];

const MOBILE_BREAKPOINT = 768;

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < MOBILE_BREAKPOINT);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const filteredMenus = menuItems.filter(item =>
    !item.roles || (user && item.roles.includes(user.role))
  );

  const selectedKey = '/' + (location.pathname.split('/')[1] || '');

  const navigateMenu = (key: string) => {
    navigate(key);
    setMobileDrawerOpen(false);
  };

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

  const MenuContent = (
    <>
      <div style={{
        height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontWeight: 700, fontSize: 18, borderBottom: '1px solid rgba(255,255,255,.1)'
      }}>
        📹 监控运维平台
      </div>
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[selectedKey]}
        items={filteredMenus}
        onClick={({ key }) => navigateMenu(key)}
      />
    </>
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* 桌面端：固定侧边栏 */}
      {!isMobile && (
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          theme="dark"
          width={220}
          style={{ position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 10 }}
        >
          <div style={{
            height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: collapsed ? 16 : 18,
            borderBottom: '1px solid rgba(255,255,255,.1)'
          }}>
            {collapsed ? '📹' : '📹 监控运维平台'}
          </div>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[selectedKey]}
            items={filteredMenus}
            onClick={({ key }) => navigateMenu(key)}
          />
        </Sider>
      )}

      {/* 移动端：Drawer 抽屉 */}
      {isMobile && (
        <Drawer
          placement="left"
          open={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
          width={240}
          bodyStyle={{ padding: 0, background: '#001529' }}
          headerStyle={{ display: 'none' }}
        >
          {MenuContent}
        </Drawer>
      )}

      <Layout style={{
        marginLeft: isMobile ? 0 : (collapsed ? 80 : 220),
        transition: 'all .2s'
      }}>
        <Header style={{
          background: '#fff', padding: isMobile ? '0 12px' : '0 24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          borderBottom: '1px solid #f0f0f0', position: 'sticky', top: 0, zIndex: 9
        }}>
          {isMobile && (
            <Button type="text" icon={<MenuOutlined />} onClick={() => setMobileDrawerOpen(true)} />
          )}
          {!isMobile && <div />}
          <Space size={isMobile ? 12 : 24}>
            <Badge count={0} size="small">
              <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} />
            </Badge>
            <Dropdown menu={userMenu} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: '#1677ff' }} />
                {!isMobile && <Text>{user?.real_name || user?.username}</Text>}
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ padding: isMobile ? 12 : 24, background: '#f5f5f5', minHeight: 'calc(100vh - 64px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}

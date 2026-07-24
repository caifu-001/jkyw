import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import MainLayout from '@/components/MainLayout';
import LoginPage from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import CameraList from '@/pages/CameraList';
import CameraDetail from '@/pages/CameraDetail';
import CameraScan from '@/pages/CameraScan';
import WorkOrderList from '@/pages/WorkOrderList';
import WorkOrderDetail from '@/pages/WorkOrderDetail';
import UserList from '@/pages/UserList';
import DepartmentPage from '@/pages/DepartmentPage';
import ScannerPage from '@/pages/ScannerPage';
import GisMap from '@/pages/GisMap';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore(s => s.token);
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  const token = useAuthStore(s => s.token);

  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/scan" element={<CameraScan />} />
      <Route path="/scanner" element={<PrivateRoute><ScannerPage /></PrivateRoute>} />
      <Route path="/" element={<PrivateRoute><MainLayout /></PrivateRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="cameras" element={<CameraList />} />
        <Route path="cameras/:id" element={<CameraDetail />} />
        <Route path="work-orders" element={<WorkOrderList />} />
        <Route path="work-orders/:id" element={<WorkOrderDetail />} />
        <Route path="users" element={<UserList />} />
        <Route path="departments" element={<DepartmentPage />} />
        <Route path="gis" element={<GisMap />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

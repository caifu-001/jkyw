// 用户角色
export type UserRole = 'admin' | 'inspector' | 'repair' | 'owner';

// 摄像头状态
export type CameraStatus = 'normal' | 'fault' | 'offline' | 'scrapped';

// 摄像头类型
export type CameraType = 'box' | 'dome' | 'ptz' | 'bullet' | 'fisheye' | 'thermal' | 'other';

// 工单状态
export type OrderStatus = 'pending' | 'assigned' | 'repairing' | 'done' | 'confirmed' | 'closed';

// 故障类型
export type FaultType = 'offline' | 'blurry' | 'snow' | 'no_signal' | 'ptz_stuck' | 'damage' | 'other';

// 故障级别
export type FaultLevel = 'critical' | 'major' | 'minor';

export interface User {
  id: number;
  username: string;
  real_name: string;
  phone: string;
  email: string;
  role: UserRole;
  avatar: string;
  status: number;
  department_id: number | null;
  department_name: string;
  created_at: string;
}

export interface Department {
  id: number;
  name: string;
  parent_id: number | null;
  manager: string;
  phone: string;
  children?: Department[];
}

export interface Camera {
  id: number;
  code: string;
  name: string;
  ip: string;
  mac: string;
  serial_no: string;
  brand: string;
  model: string;
  type: CameraType;
  status: CameraStatus;
  department_id: number | null;
  department_name: string;
  manager_id: number | null;
  manager_name: string;
  location: string;
  longitude: number | null;
  latitude: number | null;
  install_date: string | null;
  warranty_start: string | null;
  warranty_end: string | null;
  resolution: string;
  stream_url: string;
  qr_code_url: string;
  platform_type: string;
  platform_id: string;
  remark: string;
  created_at: string;
  updated_at: string;
}

export interface WorkOrder {
  id: number;
  order_no: string;
  camera_id: number;
  camera_name: string;
  camera_code: string;
  camera_ip: string;
  camera_location: string;
  reporter_id: number;
  reporter_name: string;
  fault_type: FaultType;
  fault_desc: string;
  fault_level: FaultLevel;
  photo_urls: string[];
  status: OrderStatus;
  assigned_to: number | null;
  assignee_name: string;
  repair_desc: string;
  repair_photos: string[];
  reported_at: string;
  assigned_at: string | null;
  repaired_at: string | null;
  confirmed_at: string | null;
  closed_at: string | null;
  created_at: string;
}

export interface PageResult<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CameraStats {
  total: number;
  normal_count: number;
  fault_count: number;
  offline_count: number;
  scrapped_count: number;
}

export interface OrderStats {
  total: number;
  pending: number;
  assigned: number;
  repairing: number;
  done: number;
  confirmed: number;
  closed: number;
}

export interface GeoCamera {
  id: number;
  code: string;
  name: string;
  status: CameraStatus;
  longitude: number;
  latitude: number;
  location: string;
  brand: string;
  ip: string;
}

export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message: string;
}

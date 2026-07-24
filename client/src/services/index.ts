import api from './api';
import type { ApiResponse, User, Camera, WorkOrder, Department, CameraStats, OrderStats, GeoCamera } from '@/types';

// ===== 认证 =====
export const authApi = {
  login: (data: { username: string; password: string }) =>
    api.post<ApiResponse<{ token: string; user: User }>>('/auth/login', data),
  me: () => api.get<ApiResponse<User>>('/auth/me'),
  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    api.post<ApiResponse>('/auth/change-password', data),
};

// ===== 摄像头 =====
export const cameraApi = {
  list: (params?: any) => api.get<ApiResponse<any>>('/cameras', { params }),
  detail: (id: number) => api.get<ApiResponse<Camera>>(`/cameras/${id}`),
  publicDetail: (code: string) => api.get<ApiResponse<Camera>>(`/public/camera/${code}`),
  create: (data: any) => api.post<ApiResponse>('/cameras', data),
  update: (id: number, data: any) => api.put<ApiResponse>(`/cameras/${id}`, data),
  delete: (id: number) => api.delete<ApiResponse>(`/cameras/${id}`),
  batchImport: (data: any[]) => api.post<ApiResponse<any>>('/cameras/batch-import', data),
  stats: () => api.get<ApiResponse<CameraStats>>('/cameras/stats'),
  geoData: (params?: any) => api.get<ApiResponse<GeoCamera[]>>('/cameras/geo', { params }),
  generateQrCode: (id: number) => api.post<ApiResponse<{ qr_code_url: string }>>(`/cameras/${id}/qrcode`),
  batchQrCode: (ids: number[]) => api.post<ApiResponse<any[]>>('/cameras/batch-qrcode', { ids }),
  syncHikvision: () => api.post<ApiResponse<any>>('/cameras/sync/hikvision'),
  syncDahua: () => api.post<ApiResponse<any>>('/cameras/sync/dahua'),
};

// ===== 工单 =====
export const workOrderApi = {
  list: (params?: any) => api.get<ApiResponse<any>>('/work-orders', { params }),
  detail: (id: number) => api.get<ApiResponse<WorkOrder>>(`/work-orders/${id}`),
  create: (data: any) => api.post<ApiResponse<any>>('/work-orders', data),
  assign: (id: number, assigned_to: number) => api.put<ApiResponse>(`/work-orders/${id}/assign`, { assigned_to }),
  startRepair: (id: number) => api.put<ApiResponse>(`/work-orders/${id}/start`),
  completeRepair: (id: number, data: { repair_desc: string; repair_photos: string[] }) =>
    api.put<ApiResponse>(`/work-orders/${id}/complete`, data),
  confirm: (id: number) => api.put<ApiResponse>(`/work-orders/${id}/confirm`),
  close: (id: number) => api.put<ApiResponse>(`/work-orders/${id}/close`),
  stats: (params?: any) => api.get<ApiResponse<OrderStats>>('/work-orders/stats', { params }),
};

// ===== 用户 =====
export const userApi = {
  list: (params?: any) => api.get<ApiResponse<any>>('/users', { params }),
  detail: (id: number) => api.get<ApiResponse<User>>(`/users/${id}`),
  create: (data: any) => api.post<ApiResponse>('/users', data),
  update: (id: number, data: any) => api.put<ApiResponse>(`/users/${id}`, data),
  delete: (id: number) => api.delete<ApiResponse>(`/users/${id}`),
  repairers: () => api.get<ApiResponse<User[]>>('/users/repairers'),
};

// ===== 部门 =====
export const departmentApi = {
  list: () => api.get<ApiResponse<Department[]>>('/departments'),
  tree: () => api.get<ApiResponse<Department[]>>('/departments/tree'),
  create: (data: any) => api.post<ApiResponse>('/departments', data),
  update: (id: number, data: any) => api.put<ApiResponse>(`/departments/${id}`, data),
  delete: (id: number) => api.delete<ApiResponse>(`/departments/${id}`),
};

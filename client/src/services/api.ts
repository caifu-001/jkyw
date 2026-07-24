import axios from 'axios';
import { message } from 'antd';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

// 请求拦截器：携带 Token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('jkyw_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器：统一错误处理
api.interceptors.response.use(
  response => response,
  error => {
    const { status, data } = error.response || {};
    if (status === 401) {
      localStorage.removeItem('jkyw_token');
      localStorage.removeItem('jkyw_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      message.error('登录已过期，请重新登录');
    } else if (data?.message) {
      message.error(data.message);
    } else {
      message.error('网络请求失败');
    }
    return Promise.reject(error);
  }
);

export default api;

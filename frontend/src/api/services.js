import axiosClient from './axiosClient';

export const healthApi = {
  check: () => axiosClient.get('/api/health').then((r) => r.data)
};

export const authApi = {
  register: (payload) => axiosClient.post('/api/auth/register', payload).then((r) => r.data),
  login: (payload) => axiosClient.post('/api/auth/login', payload).then((r) => r.data)
};

export const userApi = {
  getMe: () => axiosClient.get('/api/users/me').then((r) => r.data),
  getMyAccessStatus: () => axiosClient.get('/api/users/me/access-status').then((r) => r.data),
  updateProfile: (payload) => axiosClient.put('/api/users/me', payload).then((r) => r.data),
  verifyProtectedAccess: () => axiosClient.get('/api/users/me/protected-check').then((r) => r.data)
};

export const adminApi = {
  getDashboard: () => axiosClient.get('/api/admin/dashboard').then((r) => r.data),
  getUsers: (params = {}) => axiosClient.get('/api/admin/users', { params }).then((r) => r.data),
  grantAccess: (userId, remarks) =>
    axiosClient.post(`/api/admin/users/${userId}/grant`, { remarks }).then((r) => r.data),
  revokeAccess: (userId, remarks) =>
    axiosClient.post(`/api/admin/users/${userId}/revoke`, { remarks }).then((r) => r.data),
  restoreAccess: (userId, remarks) =>
    axiosClient.post(`/api/admin/users/${userId}/restore`, { remarks }).then((r) => r.data),
  getUserHistory: (userId) =>
    axiosClient.get(`/api/admin/users/${userId}/history`).then((r) => r.data),
  getAllHistory: (params = {}) =>
    axiosClient.get('/api/admin/history', { params }).then((r) => r.data)
};

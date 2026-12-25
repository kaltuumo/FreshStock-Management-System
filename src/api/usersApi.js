import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||   'https://fresh-stock-management-system-api.vercel.app/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function getAllUsers() {
  const res = await apiClient.get('/users/all-users');
  return Array.isArray(res.data?.data)
    ? res.data.data
    : Array.isArray(res.data)
      ? res.data
      : [];
}

export async function createUser(payload) {
  const res = await apiClient.post('/users/create-user', payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function updateUser(id, payload) {
  const res = await apiClient.put(`/users/update-user/${id}`, payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function deleteUser(id) {
  const res = await apiClient.delete(`/users/delete-user/${id}`);
  return res.data;
}
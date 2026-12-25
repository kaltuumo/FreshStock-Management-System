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

export async function getAllSuppliers() {
  const res = await apiClient.get('/suppliers/all-suppliers');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function createSupplier(payload) {
  const res = await apiClient.post('/suppliers/create-supplier', payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function updateSupplier(id, payload) {
  const res = await apiClient.put(`/suppliers/update-supplier/${id}`, payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function deleteSupplier(id) {
  const res = await apiClient.delete(`/suppliers/delete-supplier/${id}`);
  return res.data;
}
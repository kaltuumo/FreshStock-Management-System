import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://fresh-stock-management-system-api.vercel.app/api';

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

export async function getAllCustomers() {
  const res = await apiClient.get('/customers/all-customers');
  const raw =
    res.data?.data ??
    res.data?.result ??
    res.data?.customers ??
    res.data;

  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.customers)) return raw.customers;
  return [];
}

export async function createCustomer(payload) {
  const res = await apiClient.post('/customers/create-customer', payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function updateCustomer(id, payload) {
  const res = await apiClient.put(`/customers/update-customer/${id}`, payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function deleteCustomer(id) {
  const res = await apiClient.delete(`/customers/delete-customer/${id}`);
  return res.data;
}
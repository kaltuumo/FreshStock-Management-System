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

export async function getAllExpenses() {
  const res = await apiClient.get('/expenses/all-expenses');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

export async function createExpense(payload) {
  const res = await apiClient.post('/expenses/create-expense', payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function updateExpense(id, payload) {
  const res = await apiClient.put(`/expenses/update-expense/${id}`, payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function deleteExpense(id) {
  const res = await apiClient.delete(`/expenses/delete-expense/${id}`);
  return res.data;
}
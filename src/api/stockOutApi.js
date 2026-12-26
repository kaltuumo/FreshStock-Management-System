import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://fresh-stock-management-system-api.vercel.app/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const stockOutApi = {
  getAll: async () => {
    const { data } = await apiClient.get('/stockout/all-stockout');
    return data;
  },
  getPending: async () => {
    const { data } = await apiClient.get('/stockout/get-pending');
    return data;
  },
  getStatistics: async () => {
    const { data } = await apiClient.get('/stockout/statistics');
    return data;
  },
  create: async (payload) => {
    const { data } = await apiClient.post('/stockout/create-stockout', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await apiClient.put(`/stockout/update-stockout/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await apiClient.delete(`/stockout/delete-stockout/${id}`);
    return data;
  },
};

export default stockOutApi;
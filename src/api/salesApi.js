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

export const getSales = async () => {
  const { data } = await apiClient.get('/sales/all-sales');
  return data;
};

export const createSale = async (payload) => {
  const { data } = await apiClient.post('/sales/create-sale', payload);
  return data;
};

export const updateSale = async (id, payload) => {
  const { data } = await apiClient.put(`/sales/update-sale/${id}`, payload);
  return data;
};

export const putSales = async (idOrPayload, payload) => {
  if (typeof idOrPayload === 'object' && idOrPayload !== null) {
    const id = idOrPayload._id || idOrPayload.id;
    return updateSale(id, idOrPayload);
  }
  return updateSale(idOrPayload, payload);
};

export const deleteSale = async (id) => {
  const { data } = await apiClient.delete(`/sales/delete-sale/${id}`);
  return data;
};

export const deleteSales = deleteSale;

export const salesApi = {
  getAll: getSales,
  create: createSale,
  update: updateSale,
  put: putSales,
  remove: deleteSale,
};

export default salesApi;
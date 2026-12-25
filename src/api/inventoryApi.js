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

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  return [];
};

export async function getAllStockIn() {
  const res = await apiClient.get('/stockin/all-stockin');
  return extractList(res.data);
}

export async function getAllStockOut() {
  const res = await apiClient.get('/stockout/all-stockout');
  return extractList(res.data);
}

export async function getInventoryStats() {
  const [inRes, outRes] = await Promise.allSettled([
    getAllStockIn(),
    getAllStockOut(),
  ]);

  const stockIn = inRes.status === 'fulfilled' ? inRes.value : [];
  const stockOut = outRes.status === 'fulfilled' ? outRes.value : [];

  const totalStock = stockIn.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );
  const totalStockOut = stockOut.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0),
    0
  );

  const availableStock = Math.max(totalStock - totalStockOut, 0);
  const lowStock = availableStock <= 50 ? availableStock : 0;

  const errors = [];
  if (inRes.status === 'rejected') {
    errors.push(
      `Stock In: ${
        inRes.reason?.response?.data?.message ||
        inRes.reason?.message ||
        'Request failed'
      }`
    );
  }
  if (outRes.status === 'rejected') {
    errors.push(
      `Stock Out: ${
        outRes.reason?.response?.data?.message ||
        outRes.reason?.message ||
        'Request failed'
      }`
    );
  }

  return {
    stockIn,
    stockOut,
    totalStock,
    totalStockOut,
    availableStock,
    lowStock,
    error: errors.length ? errors.join(' | ') : '',
  };
}

export async function getInventorySources() {
  const stats = await getInventoryStats();
  return {
    stockIn: stats.stockIn,
    stockOut: stats.stockOut,
    error: stats.error,
  };
}
import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "https://fresh-stock-management-system-api.vercel.app/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const salesApi = {
  getAllSales: async (params = {}) => {
    const { data } = await apiClient.get("/sales/all-sales", { params });
    return data;
  },

  getSaleById: async (id) => {
    const { data } = await apiClient.get(`/sales/sale/${id}`);
    return data;
  },

  createSale: async (payload) => {
    const { data } = await apiClient.post("/sales/create-sale", payload);
    return data;
  },

  updateSale: async (id, payload) => {
    const { data } = await apiClient.put(`/sales/update-sale/${id}`, payload);
    return data;
  },

  deleteSale: async (id) => {
    const { data } = await apiClient.delete(`/sales/delete-sale/${id}`);
    return data;
  },
};

// Backward-compatible named exports
export const getSales = (params = {}) => salesApi.getAllSales(params);
export const postSales = (payload) => salesApi.createSale(payload);
export const putSales = (id, payload) => salesApi.updateSale(id, payload);
export const deleteSales = (id) => salesApi.deleteSale(id);

export default salesApi;
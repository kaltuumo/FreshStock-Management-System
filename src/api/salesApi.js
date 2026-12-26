import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "https://fresh-stock-management-system-api.vercel.app/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const salesApi = {
  getAllSales: async ({ search = "", method = "" } = {}) => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (method) params.method = method;

    const { data } = await apiClient.get("/sales/all-sales", { params });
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

export default salesApi;
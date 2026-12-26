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

export const returnsApi = {
  getAllReturns: async ({ search = "", type = "", status = "" } = {}) => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (type) params.type = type;
    if (status) params.status = status;

    const { data } = await apiClient.get("/returns/all-returns", { params });
    return data;
  },

  createReturn: async (payload) => {
    const { data } = await apiClient.post("/returns/create-return", payload);
    return data;
  },

  updateReturn: async (id, payload) => {
    const { data } = await apiClient.put(`/returns/update-return/${id}`, payload);
    return data;
  },

  deleteReturn: async (id) => {
    const { data } = await apiClient.delete(`/returns/delete-return/${id}`);
    return data;
  },
};

export default returnsApi;
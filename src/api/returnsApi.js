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

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const extractReturnsArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.returns)) return payload.returns;
  if (Array.isArray(payload.result)) return payload.result;
  if (Array.isArray(payload.data?.returns)) return payload.data.returns;
  if (Array.isArray(payload.data?.data)) return payload.data.data;
  return [];
};

export const returnsApi = {
  getAllReturns: async ({ search = "", type = "", status = "" } = {}) => {
    const params = {};
    if (String(search).trim()) params.search = String(search).trim();
    if (type) params.type = type;
    if (status) params.status = status;

    const { data } = await apiClient.get("/returns/all-returns", { params });
    const list = extractReturnsArray(data);

    // Waxay ilaalinaysaa qaabkii hore (data.data / data.returns) oo aan 0 noqon
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object") {
      return {
        ...data,
        data: Array.isArray(data.data) ? data.data : list,
        returns: list,
      };
    }
    return list;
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
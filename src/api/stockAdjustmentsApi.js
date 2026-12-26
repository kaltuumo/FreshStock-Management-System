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

export const stockAdjustmentsApi = {
  getAllAdjustments: async ({ search = "", type = "" } = {}) => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (type) params.type = type;

    const { data } = await apiClient.get("/stock-adjustments/all-adjustments", {
      params,
    });
    return data;
  },

  createAdjustment: async (payload) => {
    const { data } = await apiClient.post(
      "/stock-adjustments/create-adjustment",
      payload
    );
    return data;
  },

  updateAdjustment: async (id, payload) => {
    const { data } = await apiClient.put(
      `/stock-adjustments/update-adjustment/${id}`,
      payload
    );
    return data;
  },

  deleteAdjustment: async (id) => {
    const { data } = await apiClient.delete(
      `/stock-adjustments/delete-adjustment/${id}`
    );
    return data;
  },
};

export default stockAdjustmentsApi;
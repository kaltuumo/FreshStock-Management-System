import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "https://fresh-stock-management-system-api.vercel.app/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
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

export async function getAllCategories() {
  const res = await apiClient.get("/categories/all-categories");
  return Array.isArray(res.data?.data)
    ? res.data.data
    : Array.isArray(res.data)
      ? res.data
      : [];
}

export async function createCategory(payload) {
  const res = await apiClient.post("/categories/create-category", payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function updateCategory(id, payload) {
  const res = await apiClient.put(`/categories/update-category/${id}`, payload);
  return res.data?.result ?? res.data?.data ?? res.data;
}

export async function deleteCategory(id) {
  const res = await apiClient.delete(`/categories/delete-category/${id}`);
  return res.data;
}

export default {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
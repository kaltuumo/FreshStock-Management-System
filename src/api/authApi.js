
import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://fresh-stock-management-system-api.vercel.app/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// GET: Soo aqri dhammaan users-ka
export async function getUsers() {
  const res = await api.get('/users/all-users');
  return Array.isArray(res.data?.data) ? res.data.data : [];
}

// POST: Samee user cusub
export async function createUser(payload) {
  const res = await api.post('/users/create-user', payload);
  return res.data?.result || res.data;
}

// PUT: Cusboonaysii user jira
export async function updateUser(id, payload) {
  const res = await api.put(`/users/update-user/${id}`, payload);
  return res.data?.result || res.data;
}

// DELETE: Tirtir user
export async function deleteUser(id) {
  const res = await api.delete(`/users/delete-user/${id}`);
  return res.data;
}

// POST: Hubi login-ka backend-ka (bcrypt.compare)
export async function loginWithUsersApi(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();

  try {
    const res = await api.post('/users/login', {
      email: cleanEmail,
      password,
    });

    if (res.data?.success === false) {
      throw new Error(
        res.data?.message || 'Email ama password waa khalad.'
      );
    }

    return res.data?.user || res.data?.result || res.data;
  } catch (err) {
    throw new Error(
      err?.response?.data?.message ||
        err?.message ||
        'Email ama password waa khalad.'
    );
  }
}

export default api;

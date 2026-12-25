import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import AddUsers from './AddUsers';
import UpdateUser from './UpdateUser';
import DeleteUser from './DeleteUser';
import {
  Plus,
  SquarePen,
  Trash2,
  Save,
  CheckCircle2,
  X,
  RefreshCw,
} from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://fresh-stock-management-system-api.vercel.app/api';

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

const defaultSettings = {
  currency: 'USD ($)',
  businessName: 'Avocado Business',
};

const normalizeStatusForUi = (status) => {
  const val = String(status || 'active').toLowerCase();
  if (val === 'active') return 'Active';
  if (val === 'inactive') return 'Inactive';
  if (val === 'suspended') return 'Suspended';
  return 'Active';
};

const normalizeRoleForUi = (role) => {
  const val = String(role || 'staff').toLowerCase();
  if (val === 'admin') return 'Admin';
  if (val === 'manager') return 'Manager';
  return 'Staff';
};

const normalizeUser = (u, idx = 0) => ({
  id: u?._id || u?.id || `local-${idx}`,
  fullname: u?.fullname || u?.name || 'User',
  email: u?.email || '',
  phone: u?.phone || '-',
  role: normalizeRoleForUi(u?.role),
  status: normalizeStatusForUi(u?.status),
  createdDate: u?.createdDate || '',
  createdTime: u?.createdTime || '',
  updateDate: u?.updateDate || '',
  updateTime: u?.updateTime || '',
});

export default function Users() {
  const [activeTab, setActiveTab] = useState('users');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sectionTab, setSectionTab] = useState('users'); // 'users' | 'settings'

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('freshstock_settings');
      return saved ? JSON.parse(saved) : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [updatingUser, setUpdatingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const persistLocalBackup = (list) => {
    try {
      localStorage.setItem('freshstock_users', JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiClient.get('/users/all-users');
      const rawList = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
          : [];
      const normalized = rawList.map((u, idx) => normalizeUser(u, idx));
      setUsers(normalized);
      persistLocalBackup(normalized);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Waa la waayay liiska users-ka ee server-ka.';
      setErrorMsg(msg);
      try {
        const saved = localStorage.getItem('freshstock_users');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setUsers(parsed);
        }
      } catch {
        // ignore
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSaveSettings = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem('freshstock_settings', JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
    showToast('System settings saved.');
  };

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-white p-5 md:p-7 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Sub Tabs: Users / Settings */}
        <div className="flex items-center gap-6 border-b border-gray-200 mb-6">
          <button
            type="button"
            onClick={() => setSectionTab('users')}
            className={`pb-3 text-base font-bold transition cursor-pointer border-b-2 -mb-[1px] ${
              sectionTab === 'users'
                ? 'text-[#16a34a] border-[#16a34a]'
                : 'text-gray-700 border-transparent hover:text-gray-900'
            }`}
          >
            Users
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('settings')}
            className={`pb-3 text-base font-bold transition cursor-pointer border-b-2 -mb-[1px] ${
              sectionTab === 'settings'
                ? 'text-[#16a34a] border-[#16a34a]'
                : 'text-gray-700 border-transparent hover:text-gray-900'
            }`}
          >
            Settings
          </button>
        </div>

        {/* Toast */}
        {toast && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-[#e6f9ed] border border-[#b7e9ca] text-[#0f5132] text-sm font-medium flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />
              {toast}
            </span>
            <button
              type="button"
              onClick={() => setToast('')}
              className="text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Error */}
        {errorMsg && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-medium flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-amber-700 hover:text-amber-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {sectionTab === 'users' && (
          <>
            {/* Manage System Users Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <h2 className="text-xl font-extrabold text-[#072916]">
                Manage System Users
              </h2>

              <div className="flex items-center gap-2.5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={fetchUsers}
                  disabled={loading}
                  className="inline-flex items-center gap-2 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAddOpen(true)}
                  className="inline-flex items-center gap-2 bg-[#0b7a3e] hover:bg-[#096232] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" strokeWidth={2.5} />
                  <span>Add User</span>
                </button>
              </div>
            </div>

            {/* Users Table */}
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden mb-8">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-800 font-bold bg-[#fafcfb]">
                      <th className="py-3.5 px-5 w-14">#</th>
                      <th className="py-3.5 px-5">Name</th>
                      <th className="py-3.5 px-5">Email</th>
                      <th className="py-3.5 px-5">Phone</th>
                      <th className="py-3.5 px-5">Role</th>
                      <th className="py-3.5 px-5">Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-9 text-center text-gray-500 text-sm"
                        >
                          Soo raraya users-ka...
                        </td>
                      </tr>
                    ) : users.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="py-9 text-center text-gray-500 text-sm"
                        >
                          Weli user lama darin.
                        </td>
                      </tr>
                    ) : (
                      users.map((user, idx) => (
                        <tr
                          key={user.id}
                          className="border-b border-gray-100 last:border-none hover:bg-gray-50/80"
                        >
                          <td className="py-4 px-5 text-gray-700 font-medium">
                            {idx + 1}
                          </td>
                          <td className="py-4 px-5 font-bold text-gray-900">
                            {user.fullname}
                          </td>
                          <td className="py-4 px-5 text-gray-800">
                            {user.email}
                          </td>
                          <td className="py-4 px-5 text-gray-800 whitespace-nowrap">
                            {user.phone}
                          </td>
                          <td className="py-4 px-5 text-gray-800">
                            {user.role}
                          </td>
                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold ${
                                user.status === 'Active'
                                  ? 'bg-[#e6f9ed] text-[#15803d]'
                                  : user.status === 'Suspended'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {user.status}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setUpdatingUser(user)}
                                title="Edit User"
                                className="w-9 h-9 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                              >
                                <SquarePen className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingUser(user)}
                                title="Delete User"
                                className="w-9 h-9 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* System Settings Section */}
        <div>
          <h3 className="text-lg font-extrabold text-[#072916] mb-4">
            System Settings
          </h3>

          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-5 md:p-6 space-y-5"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <label className="md:col-span-3 text-sm font-bold text-gray-800">
                Currency
              </label>
              <div className="md:col-span-9">
                <select
                  value={settings.currency}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      currency: e.target.value,
                    }))
                  }
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                >
                  <option value="USD ($)">USD ($)</option>
                  <option value="SOS (Sh.So)">SOS (Sh.So)</option>
                  <option value="KES (KSh)">KES (KSh)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <label className="md:col-span-3 text-sm font-bold text-gray-800">
                Business Name
              </label>
              <div className="md:col-span-6">
                <input
                  type="text"
                  value={settings.businessName}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      businessName: e.target.value,
                    }))
                  }
                  placeholder="Avocado Business"
                  className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-medium text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                />
              </div>
              <div className="md:col-span-3 flex md:justify-end">
                <button
                  type="submit"
                  className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-[#0b7a3e] hover:bg-[#096232] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Settings</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Add User Modal */}
      <AddUsers
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSuccess={async () => {
          showToast('User added.');
          await fetchUsers();
        }}
      />

      {/* Update User Modal */}
      <UpdateUser
        isOpen={Boolean(updatingUser)}
        user={updatingUser}
        onClose={() => setUpdatingUser(null)}
        onSuccess={async () => {
          showToast('User updated.');
          await fetchUsers();
        }}
      />

      {/* Delete User Confirmation Alert */}
      <DeleteUser
        isOpen={Boolean(deletingUser)}
        user={deletingUser}
        onClose={() => setDeletingUser(null)}
        onSuccess={async () => {
          showToast('User deleted from database.');
          await fetchUsers();
        }}
      />
    </div>
  );
}
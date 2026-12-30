import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import AddUsers from './AddUsers';
import UserDetailModal from './UserDetailModal';
import UpdateUser from './UpdateUser';
import DeleteUser from './DeleteUser';
import {
  Plus,
  Eye,
  SquarePen,
  Trash2,
  Save,
  CheckCircle2,
  X,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://fresh-stock-management-system-api.vercel.app/api';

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
  if (val === 'sales') return 'Sales';
  if (val === 'storekeeper') return 'Storekeeper';
  return 'Staff';
};

const normalizeUser = (u, idx = 0) => ({
  id: u?._id || u?.id || `local-${idx}`,
  fullname: u?.fullname || u?.name || 'User',
  email: u?.email || '',
  phone: u?.phone || '-',
  role: normalizeRoleForUi(u?.role),
  status: normalizeStatusForUi(u?.status),
  avatar:
    u?.avatar || u?.avatarUrl || u?.photo || u?.image || u?.profileImage || '',
  createdAt: u?.createdAt || '',
  createdDate: u?.createdDate || '',
  createdTime: u?.createdTime || '',
  updateDate: u?.updateDate || '',
  updateTime: u?.updateTime || '',
});

const rolesData = [
  {
    role: 'Admin',
    description:
      'Full access to dashboard, inventory, sales, reports, users and settings.',
    permissions: [
      'All Modules',
      'Manage Users',
      'System Settings',
      'View Reports',
    ],
  },
  {
    role: 'Manager',
    description:
      'Manage stock, suppliers, customers, sales, expenses and view reports.',
    permissions: ['Stock In/Out', 'Sales', 'Expenses', 'View Reports'],
  },
  {
    role: 'Sales',
    description:
      'Create sales invoices, manage customers and check available stock.',
    permissions: ['Create Sales', 'View Inventory', 'Manage Customers'],
  },
  {
    role: 'Storekeeper',
    description:
      'Handle stock-in, stock-out, inventory tracking and adjustments.',
    permissions: ['Stock In/Out', 'Inventory', 'Stock Adjustments'],
  },
];

export default function Users() {
  const [activeTab, setActiveTab] = useState('users');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sectionTab, setSectionTab] = useState('users'); // 'users' | 'roles' | 'settings'

  // Pagination state for Users table
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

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
  const [detailUser, setDetailUser] = useState(null);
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

  useEffect(() => {
    setCurrentPage(1);
  }, [sectionTab, pageSize]);

  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedUsers = useMemo(
    () => users.slice(startIndex, startIndex + pageSize),
    [users, startIndex, pageSize]
  );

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
      <div className="flex-1 bg-[#f8faf9] p-5 md:p-8 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight leading-tight">
              Users &amp; Settings
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage system users and application settings.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={fetchUsers}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Add User</span>
            </button>
          </div>
        </div>

        {/* Pill Sub Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSectionTab('users')}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                sectionTab === 'users'
                  ? 'bg-[#16a34a] text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              Users
            </button>

            <button
              type="button"
              onClick={() => setSectionTab('roles')}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                sectionTab === 'roles'
                  ? 'bg-[#16a34a] text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              Roles &amp; Permissions
            </button>

            <button
              type="button"
              onClick={() => setSectionTab('settings')}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                sectionTab === 'settings'
                  ? 'bg-[#16a34a] text-white shadow-sm'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              System Settings
            </button>
          </div>

          {sectionTab === 'users' && (
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-3 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
            >
              <option value={5}>5 / page</option>
              <option value={8}>8 / page</option>
              <option value={15}>15 / page</option>
              <option value={25}>25 / page</option>
            </select>
          )}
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

        {/* TAB 1: USERS TABLE */}
        {sectionTab === 'users' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-900 font-bold">
                    <th className="py-4 px-5 w-14">#</th>
                    <th className="py-4 px-5">Name</th>
                    <th className="py-4 px-5">Email</th>
                    <th className="py-4 px-5">Role</th>
                    <th className="py-4 px-5">Status</th>
                    <th className="py-4 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-gray-500 text-sm"
                      >
                        Soo raraya users-ka...
                      </td>
                    </tr>
                  ) : paginatedUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-gray-500 text-sm"
                      >
                        Weli user lama darin.
                      </td>
                    </tr>
                  ) : (
                    paginatedUsers.map((user, idx) => (
                      <tr
                        key={user.id}
                        className="hover:bg-gray-50/70 transition-colors"
                      >
                        <td className="py-4 px-5 text-gray-700 font-semibold">
                          {startIndex + idx + 1}
                        </td>
                        <td className="py-4 px-5">
                          <button
                            type="button"
                            onClick={() => setDetailUser(user)}
                            className="flex items-center gap-3 text-left group cursor-pointer"
                          >
                            <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
                              {user.avatar ? (
                                <img
                                  src={user.avatar}
                                  alt={user.fullname}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <UserIcon className="w-4 h-4 text-[#0b7a3e]" />
                              )}
                            </div>
                            <span className="font-bold text-gray-900 group-hover:text-[#0b7a3e] transition-colors">
                              {user.fullname}
                            </span>
                          </button>
                        </td>
                        <td className="py-4 px-5 text-gray-600">
                          {user.email}
                        </td>
                        <td className="py-4 px-5 text-gray-800 font-medium">
                          {user.role}
                        </td>
                        <td className="py-4 px-5">
                          <span
                            className={`inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold ${
                              user.status === 'Active'
                                ? 'bg-[#16a34a] text-white'
                                : user.status === 'Suspended'
                                  ? 'bg-[#ef4444] text-white'
                                  : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            {user.status}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailUser(user)}
                              title="View Details"
                              className="w-8 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0b7a3e] flex items-center justify-center transition cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setUpdatingUser(user)}
                              title="Edit User"
                              className="w-8 h-8 rounded-lg bg-[#e0edff] hover:bg-[#c7dfff] text-[#2563eb] flex items-center justify-center transition cursor-pointer"
                            >
                              <SquarePen className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingUser(user)}
                              title="Delete User"
                              className="w-8 h-8 rounded-lg bg-[#ef4444] hover:bg-[#dc2626] text-white flex items-center justify-center transition cursor-pointer"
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

            {!loading && users.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-t border-gray-100 bg-gray-50/50 text-xs text-gray-600">
                <p>
                  Show{' '}
                  <span className="font-bold text-gray-900">
                    {startIndex + 1}–{Math.min(startIndex + pageSize, users.length)}
                  </span>{' '}
                  of{' '}
                  <span className="font-bold text-gray-900">{users.length}</span>
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                  >
                    Prev
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-8 h-8 rounded-lg font-bold transition cursor-pointer ${
                          safePage === pageNum
                            ? 'bg-[#16a34a] text-white'
                            : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ROLES & PERMISSIONS */}
        {sectionTab === 'roles' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rolesData.map((item) => (
              <div
                key={item.role}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-[#e6f9ed] text-[#16a34a] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-[#0f172a]">
                      {item.role}
                    </h3>
                    <p className="text-xs text-gray-500">System Role</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-4">{item.description}</p>
                <div className="flex flex-wrap gap-2">
                  {item.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="text-xs font-semibold px-3 py-1 rounded-full bg-[#f1f5f9] text-gray-700"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: SYSTEM SETTINGS */}
        {sectionTab === 'settings' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h3 className="text-lg font-extrabold text-[#072916] mb-5">
              System Settings
            </h3>

            <form onSubmit={handleSaveSettings} className="space-y-5">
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
                    className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Settings</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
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

      {/* User Detail Modal */}
      <UserDetailModal
        user={detailUser}
        onClose={() => setDetailUser(null)}
        onEdit={(u) => {
          setUpdatingUser(u);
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
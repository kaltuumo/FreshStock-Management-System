import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PackageMinus,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Search,
  Clock,
  DollarSign,
  Boxes,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import stockOutApi from '../../api/stockOutApi';
import { getAllCustomers } from '../../api/customersApi';

const DEFAULT_CUSTOMER_LABEL = 'Walk-in Customer';

const EMPTY_FORM = {
  itemName: '',
  itemCode: '',
  customerId: '',
  quantity: '',
  unitPrice: '',
  unit: 'pcs',
  paymentStatus: 'Paid',
  amountPaid: '',
  note: '',
};

const toNum = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};

const fmtMoney = (v) =>
  `$${toNum(v, 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// Xisaabi Total / Paid / Remaining / Status si sax ah
const resolvePaidAndTotal = (row) => {
  const qty = Math.max(0, toNum(row?.quantity, 0));
  const unitPrice = Math.max(0, toNum(row?.unitPrice, 0));
  const fallbackTotal = qty * unitPrice;

  const total = Math.max(
    0,
    toNum(row?.totalAmount ?? row?.amount ?? fallbackTotal, 0)
  );
  const rawStatus = row?.paymentStatus || row?.status || 'Paid';
  const rawPaid =
    row?.amountPaid ?? row?.paidAmount ?? row?.paid ?? row?.amount_paid;

  let paid = 0;
  if (rawPaid !== undefined && rawPaid !== null && rawPaid !== '') {
    paid = Math.max(0, Math.min(total, toNum(rawPaid, 0)));
  } else if (rawStatus === 'Paid') {
    paid = total;
  }

  const remaining = Math.max(0, Number((total - paid).toFixed(2)));

  let paymentStatus = rawStatus;
  if (total > 0) {
    if (paid >= total) paymentStatus = 'Paid';
    else if (paid > 0) paymentStatus = 'Partial';
    else paymentStatus = rawStatus === 'Overdue' ? 'Overdue' : 'Pending';
  }

  return { total, paid, remaining, paymentStatus };
};

// Akhri xogta API-ga
const extractList = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.customers)) return res.customers;
  if (Array.isArray(res?.stockOuts)) return res.stockOuts;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.result)) return res.data.result;
  if (Array.isArray(res?.data?.customers)) return res.data.customers;
  if (Array.isArray(res?.result?.data)) return res.result.data;
  return [];
};

const computeStatsFromRows = (list) => {
  let totalQuantity = 0;
  let totalRevenue = 0;
  let totalPaid = 0;
  let totalRemaining = 0;

  list.forEach((r) => {
    totalQuantity += toNum(r.quantity);
    const { total, paid, remaining } = resolvePaidAndTotal(r);
    totalRevenue += total;
    totalPaid += paid;
    totalRemaining += remaining;
  });

  return {
    totalRecords: list.length,
    totalQuantity,
    totalRevenue,
    totalPaid,
    totalRemaining,
  };
};

// Hubi in xogtu tahay string
const textValue = (value) => {
  if (value === undefined || value === null) return '';
  if (typeof value === 'object') return '';
  return String(value).trim();
};

// Customer Full Name
const getCustomerFullName = (customer) => {
  if (!customer || typeof customer !== 'object') return '';

  const fullName =
    customer.fullname ||
    customer.fullName ||
    customer.full_name ||
    customer.customerName ||
    customer.name ||
    [customer.firstName, customer.lastName].filter(Boolean).join(' ');

  return textValue(fullName);
};

// Customer Address
const getCustomerAddress = (customer) => {
  if (!customer || typeof customer !== 'object') return '';

  const address = customer.address;

  if (address && typeof address === 'object') {
    return [address.street, address.city, address.region, address.country]
      .map(textValue)
      .filter(Boolean)
      .join(', ');
  }

  return (
    textValue(address) ||
    textValue(customer.fullAddress) ||
    textValue(customer.customerAddress) ||
    textValue(customer.location) ||
    textValue(customer.city) ||
    ''
  );
};

// Full Name - Address
const getCustomerLabel = (customer) => {
  if (!customer || typeof customer !== 'object') {
    return DEFAULT_CUSTOMER_LABEL;
  }

  const fullName = getCustomerFullName(customer);
  const address = getCustomerAddress(customer);

  if (fullName && address) {
    return `${fullName} - ${address}`;
  }

  return (
    fullName || address || textValue(customer.phone) || DEFAULT_CUSTOMER_LABEL
  );
};

function DeleteStockOutModal({ row, customerName, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!row) return null;

  const { total, paid, remaining, paymentStatus } = resolvePaidAndTotal(row);
  const docId = row?._id || row?.id;

  const handleConfirmDelete = async () => {
    if (!docId) {
      setError('ID lama helin.');
      return;
    }

    setDeleting(true);
    setError('');
    try {
      await stockOutApi.remove(docId);
      await onDeleted?.(row);
      onClose?.();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Tirtiridda StockOut way fashilantay.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4"
      onClick={() => !deleting && onClose?.()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-extrabold text-slate-900 text-base">
            Delete Stock Out
          </h4>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <p className="text-slate-600">
            Ma hubtaa inaad tirtirto record-kan Stock Out? Ficilkan dib looma
            celin karo.
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Item:</span>
              <span className="font-bold text-slate-900">
                {row.itemName || '-'} ({row.itemCode || '-'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Customer:</span>
              <span className="font-semibold text-slate-800">
                {customerName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Quantity:</span>
              <span className="font-semibold text-slate-800">
                {toNum(row.quantity).toLocaleString()} {row.unit || 'pcs'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment:</span>
              <span className="font-semibold text-slate-800">
                Paid {fmtMoney(paid)} / Required {fmtMoney(total)} ({paymentStatus})
              </span>
            </div>
            {remaining > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">Remaining:</span>
                <span className="font-bold text-rose-600">
                  {fmtMoney(remaining)}
                </span>
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StockOutPage() {
  const [activeTab, setActiveTab] = useState('stock-out');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [rows, setRows] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [stats, setStats] = useState(() => computeStatsFromRows([]));

  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Paid' | 'Partial' | 'Pending'
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Customer ID iyo Full Name - Address isku xir
  const customerMap = useMemo(() => {
    const map = new Map();
    customers.forEach((customer) => {
      const id = customer._id || customer.id;
      if (id) {
        map.set(String(id), getCustomerLabel(customer));
      }
    });
    return map;
  }, [customers]);

  // Hel magaca customer-ka StockOut row
  const resolveRowCustomerName = useCallback(
    (row) => {
      if (!row) return DEFAULT_CUSTOMER_LABEL;

      if (row.customerId && typeof row.customerId === 'object') {
        return getCustomerLabel(row.customerId);
      }

      if (row.customer && typeof row.customer === 'object') {
        return getCustomerLabel(row.customer);
      }

      if (row.customerId) {
        const customerName = customerMap.get(String(row.customerId));
        if (customerName) return customerName;
      }

      if (typeof row.customerName === 'string' && row.customerName.trim()) {
        return row.customerName;
      }

      if (typeof row.customer === 'string' && row.customer.trim()) {
        return row.customer;
      }

      return DEFAULT_CUSTOMER_LABEL;
    },
    [customerMap]
  );

  // Soo akhri customers
  const loadCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    try {
      const response = await getAllCustomers();
      setCustomers(extractList(response));
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  // Soo akhri StockOut
  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [listRes, statsRes] = await Promise.allSettled([
        filterMode === 'pending'
          ? stockOutApi.getPending()
          : stockOutApi.getAll(),
        stockOutApi.getStatistics(),
      ]);

      if (listRes.status !== 'fulfilled') {
        setRows([]);
        setStats(computeStatsFromRows([]));
        throw listRes.reason;
      }

      const activeList = extractList(listRes.value);
      setRows(activeList);

      const fallbackStats = computeStatsFromRows(activeList);
      const statsResponse =
        statsRes.status === 'fulfilled' ? statsRes.value : null;
      const s =
        statsResponse?.data?.data ||
        statsResponse?.data ||
        statsResponse?.result ||
        null;

      if (s) {
        setStats({
          totalRecords: toNum(s.totalRecords, fallbackStats.totalRecords),
          totalQuantity: toNum(s.totalQuantity, fallbackStats.totalQuantity),
          totalRevenue: toNum(s.totalRevenue, fallbackStats.totalRevenue),
          totalPaid: toNum(s.totalPaid, fallbackStats.totalPaid),
          totalRemaining: toNum(s.totalRemaining, fallbackStats.totalRemaining),
        });
      } else {
        setStats(fallbackStats);
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta StockOut.'
      );
    } finally {
      setLoading(false);
    }
  }, [filterMode]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Search + Status Filter
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    return rows.filter((r) => {
      const { remaining, paymentStatus } = resolvePaidAndTotal(r);
      const isPending =
        remaining > 0 ||
        paymentStatus === 'Pending' ||
        paymentStatus === 'Partial';

      if (filterMode === 'pending' && !isPending) return false;
      if (statusFilter !== 'all' && paymentStatus !== statusFilter) return false;

      if (!q) return true;
      return [
        r.itemName,
        r.itemCode,
        r.note,
        paymentStatus,
        resolveRowCustomerName(r),
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [rows, search, filterMode, statusFilter, resolveRowCustomerName]);

  // Total
  const computedTotal = useMemo(
    () => Number((toNum(form.quantity) * toNum(form.unitPrice)).toFixed(2)),
    [form.quantity, form.unitPrice]
  );

  // Amount Paid
  const computedPaid = useMemo(() => {
    if (form.paymentStatus === 'Paid') return computedTotal;
    if (form.paymentStatus === 'Pending') return 0;
    return Math.max(0, Math.min(computedTotal, toNum(form.amountPaid)));
  }, [form.paymentStatus, form.amountPaid, computedTotal]);

  // Remaining
  const computedRemaining = useMemo(
    () => Math.max(0, Number((computedTotal - computedPaid).toFixed(2))),
    [computedTotal, computedPaid]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  // Edit
  const openEdit = (row) => {
    const existingCustomerId =
      typeof row.customerId === 'object' ? row.customerId?._id : row.customerId;
    const { paid, paymentStatus } = resolvePaidAndTotal(row);

    setEditingId(row._id || row.id);
    setForm({
      itemName: row.itemName || '',
      itemCode: row.itemCode || '',
      customerId: existingCustomerId ? String(existingCustomerId) : '',
      quantity: row.quantity ?? '',
      unitPrice: row.unitPrice ?? '',
      unit: row.unit || 'pcs',
      paymentStatus,
      amountPaid: paid ?? '',
      note: row.note || '',
    });
    setError('');
    setModalOpen(true);
  };

  // Payment status
  const handleStatusChange = (nextStatus) => {
    setForm((prev) => {
      const nextTotal = Number(
        (toNum(prev.quantity) * toNum(prev.unitPrice)).toFixed(2)
      );
      let nextPaid = prev.amountPaid;

      if (nextStatus === 'Paid') {
        nextPaid = String(nextTotal);
      } else if (nextStatus === 'Pending') {
        nextPaid = '0';
      }

      return {
        ...prev,
        paymentStatus: nextStatus,
        amountPaid: nextPaid,
      };
    });
  };

  // Create / Update
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const total = computedTotal;
    let status = form.paymentStatus || 'Paid';
    let paid = computedPaid;

    if (status === 'Partial') {
      if (paid <= 0) {
        setError(
          'Partial payment wuxuu u baahan yahay Amount Paid (> 0), ama dooro Pending.'
        );
        return;
      }
      if (paid >= total) {
        paid = total;
        status = 'Paid';
      }
    }

    const remaining = Math.max(0, Number((total - paid).toFixed(2)));

    setSubmitting(true);

    const payload = {
      itemName: form.itemName.trim(),
      itemCode: form.itemCode.trim(),
      customerId: form.customerId || null,
      quantity: toNum(form.quantity),
      unitPrice: toNum(form.unitPrice),
      totalAmount: total,
      amountPaid: paid,
      remaining,
      unit: (form.unit || 'pcs').trim(),
      paymentStatus: status,
      note: form.note ?? '',
    };

    try {
      if (editingId) {
        await stockOutApi.update(editingId, payload);
        showToast('StockOut waa la cusbooneysiiyay.');
      } else {
        await stockOutApi.create(payload);
        showToast(
          `StockOut la kaydiyay — Paid ${fmtMoney(paid)}, Remaining ${fmtMoney(remaining)}`
        );
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Kaydinta StockOut way fashilantay.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete callback from modal
  const handleDeletedFromModal = async (deletedRow) => {
    const targetId = deletedRow?._id || deletedRow?.id;
    setRows((prev) => prev.filter((item) => (item._id || item.id) !== targetId));
    if (editingId === targetId) {
      setEditingId(null);
      setModalOpen(false);
    }
    showToast('StockOut waa la tirtiray.');
    await loadData();
  };

  const statusBadge = (status) => {
    if (status === 'Paid') {
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200/70';
    }
    if (status === 'Partial') {
      return 'bg-blue-50 text-blue-700 border border-blue-200/70';
    }
    if (status === 'Overdue') {
      return 'bg-rose-50 text-rose-600 border border-rose-200/70';
    }
    return 'bg-amber-50 text-amber-700 border border-amber-200/70';
  };

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div className="flex-1 bg-[#f8faf9] p-5 md:p-8 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
              <PackageMinus className="w-7 h-7 text-rose-600" />
              Stock Out
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage outgoing stock, quantities, payments, and pending balances.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                loadCustomers();
                loadData();
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Stock Out
            </button>
          </div>
        </div>

        {toast && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800 flex items-center justify-between">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700 flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="text-rose-600 hover:text-rose-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Quantity</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {stats.totalQuantity.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Revenue</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {fmtMoney(stats.totalRevenue)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Amount Paid</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {fmtMoney(stats.totalPaid)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Remaining</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {fmtMoney(stats.totalRemaining)}
              </p>
            </div>
          </div>
        </div>

        {/* TABLE CARD */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 w-fit">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    filterMode === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Stock Out
                </button>

                <button
                  type="button"
                  onClick={() => setFilterMode('pending')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    filterMode === 'pending'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending Balance
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="border border-slate-200 rounded-xl px-3 py-1.5 bg-white text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="all">All</option>
                  <option value="Paid">Paid</option>
                  <option value="Partial">Partial</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, address, item..."
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <p className="text-center text-sm text-slate-500 py-10">
                Soo raraya xogta StockOut...
              </p>
            ) : filteredRows.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-10">
                Wax StockOut ah lama helin.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50/50">
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5">Customer</th>
                    <th className="py-3.5 px-5">Item &amp; Code</th>
                    <th className="py-3.5 px-5">Qty &amp; Unit Price</th>
                    <th className="py-3.5 px-5">Payment Breakdown</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => {
                    const { total, paid, remaining, paymentStatus } =
                      resolvePaidAndTotal(row);
                    const rowId = row._id || row.id;

                    return (
                      <tr
                        key={rowId}
                        className="hover:bg-slate-50/70 transition"
                      >
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-semibold text-slate-800">
                            {row.createdDate || row.date || '-'}
                          </p>
                          {(row.createdTime || row.time) && (
                            <p className="text-xs text-slate-400">
                              {row.createdTime || row.time}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-5 font-semibold text-slate-800 whitespace-nowrap">
                          {resolveRowCustomerName(row)}
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-bold text-slate-900">
                            {row.itemName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {row.itemCode}
                          </p>
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-bold text-slate-900">
                            {toNum(row.quantity).toLocaleString()}{' '}
                            {row.unit || 'pcs'}
                          </p>
                          <p className="text-xs text-slate-500">
                            Unit: {fmtMoney(row.unitPrice)}
                          </p>
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-bold text-slate-900">
                            Paid: {fmtMoney(paid)}
                          </p>
                          <p className="text-xs text-slate-500">
                            Required: {fmtMoney(total)}
                          </p>
                          {remaining > 0 && (
                            <p className="text-xs font-semibold text-rose-600">
                              Remaining: {fmtMoney(remaining)}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`text-xs font-bold px-3 py-1 rounded-full ${statusBadge(
                              paymentStatus
                            )}`}
                          >
                            {paymentStatus}
                          </span>
                        </td>

                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            className="p-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer ml-1.5"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900">
                {editingId ? 'Update Stock Out' : 'Create Stock Out'}
              </h3>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Item Name *
                  </label>
                  <input
                    required
                    value={form.itemName}
                    onChange={(e) =>
                      setForm({ ...form, itemName: e.target.value })
                    }
                    placeholder="Avocado"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Item Code *
                  </label>
                  <input
                    required
                    value={form.itemCode}
                    onChange={(e) =>
                      setForm({ ...form, itemCode: e.target.value })
                    }
                    placeholder="AVO-001"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Customer
                  </label>
                  <select
                    value={form.customerId}
                    onChange={(e) =>
                      setForm({ ...form, customerId: e.target.value })
                    }
                    disabled={loadingCustomers}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
                  >
                    <option value="">
                      {loadingCustomers
                        ? 'Soo raraya customers...'
                        : 'Walk-in Customer'}
                    </option>
                    {customers.map((cust) => {
                      const id = cust._id || cust.id;
                      return (
                        <option key={id} value={id}>
                          {getCustomerLabel(cust)}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit
                  </label>
                  <input
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="pcs"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit Price *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={form.unitPrice}
                    onChange={(e) =>
                      setForm({ ...form, unitPrice: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Payment Status
                  </label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              {form.paymentStatus === 'Partial' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Amount Paid ($) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={computedTotal}
                    step="any"
                    value={form.amountPaid}
                    onChange={(e) =>
                      setForm({ ...form, amountPaid: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">
                  Required:{' '}
                  <strong className="text-slate-900">
                    {fmtMoney(computedTotal)}
                  </strong>
                </span>
                <span className="text-emerald-700">
                  Paid: <strong>{fmtMoney(computedPaid)}</strong>
                </span>
                <span className="text-rose-600">
                  Remaining: <strong>{fmtMoney(computedRemaining)}</strong>
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Note
                </label>
                <input
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Optional note..."
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Saving...'
                    : editingId
                      ? 'Save Changes'
                      : 'Create Stock Out'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <DeleteStockOutModal
          key={deleteTarget._id || deleteTarget.id}
          row={deleteTarget}
          customerName={resolveRowCustomerName(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeletedFromModal}
        />
      )}
    </div>
  );
}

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

const SAMPLE_STOCK_OUT = [
  {
    _id: 'sample-avo-01',
    itemName: 'Avocado',
    itemCode: 'AVO-01',
    customerId: null,
    customer: null,
    quantity: 25,
    unitPrice: 2.5,
    totalAmount: 62.5,
    amountPaid: 62.5,
    remaining: 0,
    unit: 'pcs',
    paymentStatus: 'Paid',
    note: 'Default sample stock out',
    createdDate: new Date().toISOString().slice(0, 10),
    createdTime: '09:00:00',
    isSample: true,
  },
];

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

// Akhri xogta customers API-ga
const extractList = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.customers)) return res.customers;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.result)) return res.data.result;
  if (Array.isArray(res?.data?.customers)) return res.data.customers;
  if (Array.isArray(res?.result?.data)) return res.result.data;

  return [];
};

const computeStatsFromRows = (list) => ({
  totalRecords: list.length,
  totalQuantity: list.reduce((sum, r) => sum + toNum(r.quantity), 0),
  totalRevenue: list.reduce((sum, r) => sum + toNum(r.totalAmount), 0),
  totalPaid: list.reduce((sum, r) => sum + toNum(r.amountPaid), 0),
  totalRemaining: list.reduce((sum, r) => sum + toNum(r.remaining), 0),
});

// Hubi in xogtu tahay string
const textValue = (value) => {
  if (value === undefined || value === null) return '';

  if (typeof value === 'object') {
    return '';
  }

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
    [
      customer.firstName,
      customer.lastName,
    ]
      .filter(Boolean)
      .join(' ');

  return textValue(fullName);
};

// Customer Address
const getCustomerAddress = (customer) => {
  if (!customer || typeof customer !== 'object') return '';

  const address = customer.address;

  // Haddii address uu object yahay
  if (address && typeof address === 'object') {
    return [
      address.street,
      address.city,
      address.region,
      address.country,
    ]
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

  return fullName || address || textValue(customer.phone) || DEFAULT_CUSTOMER_LABEL;
};

export default function StockOutPage() {
  const [activeTab, setActiveTab] = useState('stock-out');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [rows, setRows] = useState(SAMPLE_STOCK_OUT);
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [usingSample, setUsingSample] = useState(true);
  const [stats, setStats] = useState(() =>
    computeStatsFromRows(SAMPLE_STOCK_OUT)
  );

  const [filterMode, setFilterMode] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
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

      // Haddii API-gu customer object soo celiyo
      if (row.customerId && typeof row.customerId === 'object') {
        return getCustomerLabel(row.customerId);
      }

      if (row.customer && typeof row.customer === 'object') {
        return getCustomerLabel(row.customer);
      }

      // Haddii API-gu customerId string soo celiyo
      if (row.customerId) {
        const customerName = customerMap.get(String(row.customerId));

        if (customerName) return customerName;
      }

      // Haddii API-gu customerName ama customer string soo celiyo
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
      const list = extractList(response);

      setCustomers(list);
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

      let activeList = SAMPLE_STOCK_OUT;
      let isSample = true;

      if (listRes.status === 'fulfilled') {
        const list = extractList(listRes.value);

        if (list.length > 0) {
          activeList = list;
          isSample = false;
        }

        setRows(activeList);
        setUsingSample(isSample);
      } else {
        setRows(SAMPLE_STOCK_OUT);
        setUsingSample(true);
        throw listRes.reason;
      }

      const fallbackStats = computeStatsFromRows(activeList);

      const statsResponse = statsRes.status === 'fulfilled'
        ? statsRes.value
        : null;

      const s =
        statsResponse?.data?.data ||
        statsResponse?.data ||
        statsResponse?.result ||
        null;

      if (
        !isSample &&
        s &&
        (
          toNum(s.totalRecords) > 0 ||
          toNum(s.totalQuantity) > 0 ||
          toNum(s.totalRevenue) > 0
        )
      ) {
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
          'Waa la waayay xogta StockOut (waxaa la isticmaalay sample default).'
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

  // Search
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return rows;

    return rows.filter((r) =>
      [
        r.itemName,
        r.itemCode,
        r.note,
        r.paymentStatus,
        resolveRowCustomerName(r),
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [rows, search, resolveRowCustomerName]);

  // Total
  const computedTotal = useMemo(
    () => toNum(form.quantity) * toNum(form.unitPrice),
    [form.quantity, form.unitPrice]
  );

  // Amount Paid
  const computedPaid = useMemo(() => {
    if (form.paymentStatus === 'Paid') return computedTotal;
    if (form.paymentStatus === 'Pending') return 0;

    return Math.max(
      0,
      Math.min(computedTotal, toNum(form.amountPaid))
    );
  }, [form.paymentStatus, form.amountPaid, computedTotal]);

  // Remaining
  const computedRemaining = useMemo(
    () => Math.max(0, computedTotal - computedPaid),
    [computedTotal, computedPaid]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  // Edit
  const openEdit = (row) => {
    const existingCustomerId =
      typeof row.customerId === 'object'
        ? row.customerId?._id
        : row.customerId;

    setEditingId(row.isSample ? null : row._id);

    setForm({
      itemName: row.itemName || '',
      itemCode: row.itemCode || '',
      customerId: existingCustomerId
        ? String(existingCustomerId)
        : '',
      quantity: row.quantity ?? '',
      unitPrice: row.unitPrice ?? '',
      unit: row.unit || 'pcs',
      paymentStatus: row.paymentStatus || 'Paid',
      amountPaid: row.amountPaid ?? '',
      note: row.note || '',
    });

    setModalOpen(true);
  };

  // Payment status
  const handleStatusChange = (nextStatus) => {
    setForm((prev) => {
      const nextTotal =
        toNum(prev.quantity) * toNum(prev.unitPrice);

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

    setSubmitting(true);
    setError('');

    const total = computedTotal;
    const paid = computedPaid;
    const remaining = Math.max(0, total - paid);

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
      paymentStatus: form.paymentStatus,
      note: form.note ?? '',
    };

    try {
      if (editingId) {
        await stockOutApi.update(editingId, payload);
        showToast('StockOut waa la cusbooneysiiyay.');
      } else {
        await stockOutApi.create(payload);
        showToast('StockOut cusub waa la kaydiyay.');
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

  // Delete
  const handleDelete = async (row) => {
    if (row.isSample) {
      showToast('Sample default lama tirtiri karo.');
      return;
    }

    if (!window.confirm('Ma hubtaa inaad tirtirto StockOut-kan?')) {
      return;
    }

    setError('');

    try {
      await stockOutApi.remove(row._id);

      showToast('StockOut waa la tirtiray.');

      await loadData();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Tirtiridda StockOut way fashilantay.'
      );
    }
  };

  const statusBadge = (status) => {
    if (status === 'Paid') {
      return 'bg-emerald-100 text-emerald-800';
    }

    if (status === 'Partial') {
      return 'bg-amber-100 text-amber-800';
    }

    return 'bg-rose-100 text-rose-800';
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
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Stock Out
            </button>
          </div>
        </div>

        {usingSample && (
          <div className="mb-4 rounded-xl bg-slate-100 border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700">
            Default sample row ayaa muuqda (Walk-in Customer — AVO-01).
          </div>
        )}

        {toast && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800">
            {toast}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700">
            {error}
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

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                All Stock Out
              </button>

              <button
                type="button"
                onClick={() => setFilterMode('pending')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  filterMode === 'pending'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Pending Balance
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, address, item..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50/70">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Qty</th>
                    <th className="py-3 px-4">Unit Price</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Paid</th>
                    <th className="py-3 px-4">Remaining</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((row) => (
                    <tr
                      key={row._id}
                      className="border-b border-slate-100 hover:bg-slate-50/60"
                    >
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {row.createdDate || ''}
                        {row.createdTime ? (
                          <span className="block text-[11px] text-slate-400">
                            {row.createdTime}
                          </span>
                        ) : null}
                      </td>

                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        {resolveRowCustomerName(row)}
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{row.itemName}</p>
                        <p className="text-xs text-slate-500">{row.itemCode}</p>
                      </td>

                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        {toNum(row.quantity).toLocaleString()} {row.unit || 'pcs'}
                      </td>

                      <td className="py-3 px-4 text-slate-700">
                        {fmtMoney(row.unitPrice)}
                      </td>

                      <td className="py-3 px-4 font-bold text-slate-900">
                        {fmtMoney(row.totalAmount)}
                      </td>

                      <td className="py-3 px-4 text-emerald-700 font-semibold">
                        {fmtMoney(row.amountPaid)}
                      </td>

                      <td className="py-3 px-4 text-rose-600 font-semibold">
                        {fmtMoney(row.remaining)}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge(
                            row.paymentStatus
                          )}`}
                        >
                          {row.paymentStatus || 'Pending'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer ml-1"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit
                  </label>

                  <input
                    value={form.unit}
                    onChange={(e) =>
                      setForm({ ...form, unit: e.target.value })
                    }
                    placeholder="Kg"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Payment Status
                  </label>

                  <select
                    value={form.paymentStatus}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Amount Paid
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="any"
                    disabled={form.paymentStatus !== 'Partial'}
                    value={
                      form.paymentStatus === 'Paid'
                        ? computedTotal
                        : form.paymentStatus === 'Pending'
                          ? 0
                          : form.amountPaid
                    }
                    onChange={(e) =>
                      setForm({ ...form, amountPaid: e.target.value })
                    }
                    placeholder={String(computedTotal)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100 disabled:text-slate-600"
                  />
                </div>
              </div>

              {/* CUSTOMER FULL NAME - ADDRESS */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Customer (Full Name - Address)
                </label>

                <select
                  value={form.customerId}
                  onChange={(e) =>
                    setForm({ ...form, customerId: e.target.value })
                  }
                  disabled={loadingCustomers}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
                >
                  <option value="">
                    {loadingCustomers
                      ? 'Loading customers...'
                      : DEFAULT_CUSTOMER_LABEL}
                  </option>

                  {customers.map((customer) => {
                    const id = customer._id || customer.id;

                    if (!id) return null;

                    return (
                      <option key={id} value={id}>
                        {getCustomerLabel(customer)}
                      </option>
                    );
                  })}
                </select>

                {!loadingCustomers && customers.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">
                    Customers lama helin. Hubi Customers API-ga.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Note
                </label>

                <input
                  maxLength={300}
                  value={form.note}
                  onChange={(e) =>
                    setForm({ ...form, note: e.target.value })
                  }
                  placeholder="Optional note..."
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-600 space-x-3">
                  <span>Total: {fmtMoney(computedTotal)}</span>

                  <span className="text-rose-600">
                    Remaining: {fmtMoney(computedRemaining)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {submitting
                      ? 'Saving...'
                      : editingId
                        ? 'Update'
                        : 'Save'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

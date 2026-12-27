import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import SalesHistoryModal from './SalesHistoryModal';
import UpdateSalesModal from './UpdateSalesModal';
import DeleteSalesModal from './DeleteSalesModal';
import { getSales, createSale } from '../../api/salesApi';
import { getAllCustomers } from '../../api/customersApi';
import {
  Plus,
  History,
  Calendar,
  FileCheck2,
  RotateCcw,
  CheckCircle2,
  X,
  RefreshCw,
  Search,
  Boxes,
  DollarSign,
  PackageMinus,
  Pencil,
  Trash2,
} from 'lucide-react';

const initialForm = {
  customerId: '',
  customer: '',
  quantity: '50',
  unitPrice: '1.00',
  paymentStatus: 'Paid',
  amountPaid: '',
  method: 'Cash',
  items: 'Avocado Stock',
  date: '2026-12-26',
  remarks: 'Sold in market',
};

const STORAGE_KEY = 'freshstock_sales_history_v1';

const toNum = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};

const fmtMoney = (v) =>
  `$${toNum(v, 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getText = (value) => {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  return '';
};

const formatCustomerLabel = (c) => {
  const fullName = [
    c?.fullName,
    c?.fullname,
    c?.full_name,
    c?.customerName,
    c?.customer_name,
    c?.name,
  ].find((v) => getText(v));

  const firstName = getText(c?.firstName);
  const lastName = getText(c?.lastName);

  const name = getText(fullName) || `${firstName} ${lastName}`.trim();

  const address =
    getText(c?.address) ||
    getText(c?.fullAddress) ||
    getText(c?.customerAddress) ||
    getText(c?.location) ||
    getText(c?.city);

  if (name && address) return `${name} - ${address}`;
  return name || address || '';
};

const extractCustomers = (response) => {
  const possibleLists = [
    response,
    response?.data,
    response?.result,
    response?.customers,
    response?.data?.data,
    response?.data?.customers,
    response?.result?.data,
    response?.result?.customers,
  ];
  return possibleLists.find(Array.isArray) || [];
};

const normalizeSaleRow = (row) => {
  const total = toNum(row.amount ?? row.totalAmount, 0);
  const status = row.status || row.paymentStatus || 'Paid';

  const paid =
    row.amountPaid !== undefined && row.amountPaid !== null
      ? toNum(row.amountPaid, 0)
      : status === 'Pending' || status === 'Partial'
        ? 0
        : total;

  const remaining =
    row.remaining !== undefined && row.remaining !== null
      ? toNum(row.remaining, 0)
      : Math.max(0, total - paid);

  return {
    ...row,
    id: row._id || row.id,
    _id: row._id || row.id,
    invoice: row.invoice || '',
    customer: row.customer || '',
    customerId: row.customerId || null,
    itemName: row.items || row.itemName || 'Avocado',
    itemCode: row.itemCode || row.invoice || 'AVO-01',
    quantity: toNum(row.quantity, 0),
    unitPrice: toNum(row.unitPrice, 0),
    amount: total,
    totalAmount: total,
    amountPaid: paid,
    remaining,
    paymentStatus: status,
    status,
    method: row.method || 'Cash',
    date: row.date || row.createdDate || '',
    time: row.time || row.updateTime || '',
    remarks: row.note ?? row.remarks ?? '',
  };
};

const loadLocalSales = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeSaleRow) : [];
  } catch {
    return [];
  }
};

export default function Sales() {
  const [activeTab, setActiveTab] = useState('sales');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tableFilter, setTableFilter] = useState('all'); // 'all' | 'pending'

  const [form, setForm] = useState(initialForm);
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [history, setHistory] = useState(() => loadLocalSales());
  const [apiStats, setApiStats] = useState(null);

  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [search, setSearch] = useState('');
  const [savedToast, setSavedToast] = useState('');
  const [errorToast, setErrorToast] = useState('');

  const totalAmount = useMemo(() => {
    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    return (qty * price).toFixed(2);
  }, [form.quantity, form.unitPrice]);

  const computedAmountPaid = useMemo(() => {
    const total = toNum(totalAmount);
    if (form.paymentStatus === 'Paid') return total;
    if (form.paymentStatus === 'Pending') return 0;
    return Math.max(0, Math.min(total, toNum(form.amountPaid)));
  }, [form.paymentStatus, form.amountPaid, totalAmount]);

  const stats = useMemo(() => {
    const totalQuantity = history.reduce((sum, row) => sum + toNum(row.quantity), 0);
    const computedRevenue = history.reduce(
      (sum, row) => sum + toNum(row.amount ?? row.totalAmount),
      0
    );
    const totalRevenue =
      apiStats?.totalSales !== undefined
        ? toNum(apiStats.totalSales, computedRevenue)
        : computedRevenue;

    const totalPaid = history.reduce((sum, row) => {
      if (row.amountPaid !== undefined && row.amountPaid !== null) {
        return sum + toNum(row.amountPaid);
      }
      if (row.paymentStatus === 'Pending' || row.paymentStatus === 'Partial') return sum;
      return sum + toNum(row.amount ?? row.totalAmount);
    }, 0);

    const totalRemaining = Math.max(0, computedRevenue - totalPaid);

    return {
      totalQuantity,
      totalRevenue,
      totalPaid,
      totalRemaining,
      todaySales: apiStats?.todaySales,
    };
  }, [history, apiStats]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();

    return history.filter((r) => {
      const rem = toNum(r.remaining);
      const isPending =
        rem > 0 || r.paymentStatus === 'Pending' || r.paymentStatus === 'Partial';

      if (tableFilter === 'pending' && !isPending) return false;

      if (!q) return true;
      return [
        r.invoice,
        r.date,
        r.customer,
        r.itemName,
        r.itemCode,
        r.paymentStatus,
        r.remarks,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [history, search, tableFilter]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const fetchCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    try {
      const response = await getAllCustomers();
      const list = extractCustomers(response);

      const validCustomers = list
        .filter((customer) => {
          const id = customer?._id || customer?.id;
          const label = formatCustomerLabel(customer);
          return Boolean(id && label);
        })
        .map((customer) => ({
          ...customer,
          _id: customer._id || customer.id,
          displayName: formatCustomerLabel(customer),
        }));

      setCustomers(validCustomers);
    } catch (err) {
      setErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          'Customer-ka lama soo aqrin karin.'
      );
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    setErrorToast('');
    try {
      const res = await getSales();
      const rawList = Array.isArray(res?.data) ? res.data : [];
      const normalized = rawList.map(normalizeSaleRow);
      setHistory(normalized);
      setApiStats(res?.stats || null);
    } catch (err) {
      const fallback = loadLocalSales();
      setHistory(fallback);
      setErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          'API-ga Sales waa la waayay.'
      );
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
    fetchCustomers();
  }, [fetchHistory, fetchCustomers]);

  const handleOpenCreateModal = async () => {
    setModalOpen(true);
    if (customers.length === 0) {
      await fetchCustomers();
    }
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCustomerSelect = (selectedId) => {
    const found = customers.find(
      (c) => String(c._id || c.id) === String(selectedId)
    );

    if (!found) {
      setForm((prev) => ({ ...prev, customerId: '', customer: '' }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      customerId: found._id || found.id,
      customer: formatCustomerLabel(found),
    }));
  };

  const handleReset = () => {
    setForm({
      customerId: '',
      customer: '',
      quantity: '',
      unitPrice: '',
      paymentStatus: 'Paid',
      amountPaid: '',
      method: 'Cash',
      items: 'Avocado Stock',
      date: '2026-12-26',
      remarks: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    const customerLabel = form.customer.trim();
    const noteText = form.remarks.trim() || 'Sold in market';

    if (!form.customerId || !customerLabel) {
      setErrorToast('Fadlan dooro Customer (Full Name - Address).');
      return;
    }

    if (qty <= 0 || price <= 0) {
      setErrorToast('Fadlan geli Quantity (>0) iyo Unit Price (>0).');
      return;
    }

    setSubmitting(true);
    setErrorToast('');

    try {
      const amount = Number((qty * price).toFixed(2));
      const status = form.paymentStatus || 'Paid';
      const paid = computedAmountPaid;
      const remaining = Math.max(0, amount - paid);

      const payload = {
        customer: customerLabel,
        customerId: form.customerId,
        quantity: qty,
        unitPrice: price,
        amount,
        amountPaid: paid,
        remaining,
        method: form.method || 'Cash',
        items: form.items || 'Avocado Stock',
        note: noteText,
        status,
        date: form.date,
      };

      const res = await createSale(payload);
      const created = normalizeSaleRow(
        res?.result || res?.data || { ...payload, id: String(Date.now()) }
      );

      setHistory((prev) => [created, ...prev]);
      setModalOpen(false);
      setSavedToast(
        `Sale recorded: -${qty} avocados ($${amount.toFixed(2)}) — ${status}`
      );
      setTimeout(() => setSavedToast(''), 3500);
      await fetchHistory();
    } catch (err) {
      setErrorToast(
        err?.response?.data?.message || err?.message || 'Failed to record sale'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenHistory = async () => {
    setShowHistory(true);
    await fetchHistory();
  };

  const handleUpdatedFromModal = async () => {
    await fetchHistory();
    setSavedToast('Sale waa la cusbooneysiiyay.');
    setTimeout(() => setSavedToast(''), 3500);
  };

  const handleDeletedFromModal = async (deletedRow) => {
    const targetId = deletedRow?._id || deletedRow?.id;
    setHistory((prev) =>
      prev.filter((item) => (item._id || item.id) !== targetId)
    );
    if (editTarget && (editTarget._id || editTarget.id) === targetId) {
      setEditTarget(null);
    }
    setSavedToast('Sale waa la tirtiray.');
    setTimeout(() => setSavedToast(''), 3500);
    await fetchHistory();
  };

  const statusBadge = (status) => {
    if (status === 'Paid') return 'bg-emerald-50 text-emerald-700';
    if (status === 'Partial') return 'bg-amber-50 text-amber-700';
    return 'bg-rose-50 text-rose-600';
  };

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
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
              Sales
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Record avocado sales, quantities, totals, and history.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                fetchHistory();
                fetchCustomers();
              }}
              disabled={loadingHistory || loadingCustomers}
              className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  loadingHistory || loadingCustomers ? 'animate-spin' : ''
                }`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleOpenHistory}
              className="inline-flex items-center gap-2 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 font-semibold text-sm px-3.5 py-2.5 rounded-xl cursor-pointer"
            >
              <History className="w-4 h-4 text-emerald-600" />
              <span>History</span>
              {history.length > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-emerald-600 text-white">
                  {history.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Record Sale
            </button>
          </div>
        </div>

        {savedToast && (
          <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {savedToast}
            </span>
            <button
              type="button"
              onClick={() => setSavedToast('')}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorToast && (
          <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700 flex items-center justify-between">
            <span>{errorToast}</span>
            <button
              type="button"
              onClick={() => setErrorToast('')}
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
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Remaining</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {fmtMoney(stats.totalRemaining)}
              </p>
            </div>
          </div>
        </div>

        {/* TABLE CARD (MATCHING SCREENSHOT DESIGN) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Segmented Filter Tabs */}
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setTableFilter('all')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tableFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Sales
              </button>
              <button
                type="button"
                onClick={() => setTableFilter('pending')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  tableFilter === 'pending'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pending Balance
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, item..."
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {loadingHistory ? (
              <p className="text-center text-sm text-slate-500 py-10">
                Soo raraya xogta Sales...
              </p>
            ) : filteredRows.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-10">
                Weli wax Sales ah lama kaydin.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-y border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-white">
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5">Customer</th>
                    <th className="py-3.5 px-5">Item</th>
                    <th className="py-3.5 px-5">Qty</th>
                    <th className="py-3.5 px-5">Unit Price</th>
                    <th className="py-3.5 px-5">Total</th>
                    <th className="py-3.5 px-5">Paid</th>
                    <th className="py-3.5 px-5">Remaining</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => {
                    const rem = toNum(row.remaining);
                    return (
                      <tr
                        key={row.id || row._id}
                        className="hover:bg-slate-50/70 transition"
                      >
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-medium text-slate-800">
                            {row.date || '-'}
                          </p>
                          {(row.time || row.invoice) && (
                            <p className="text-xs text-slate-400">
                              {row.time || row.invoice}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-5 font-semibold text-slate-800 whitespace-nowrap">
                          {row.customer || '-'}
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-bold text-slate-900">
                            {row.itemName || 'Avocado'}
                          </p>
                          <p className="text-xs text-slate-400">
                            {row.itemCode || 'AVO-01'}
                          </p>
                        </td>

                        <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                          {toNum(row.quantity).toLocaleString()} pcs
                        </td>

                        <td className="py-3.5 px-5 text-slate-600 whitespace-nowrap">
                          {fmtMoney(row.unitPrice)}
                        </td>

                        <td className="py-3.5 px-5 font-extrabold text-slate-900 whitespace-nowrap">
                          {fmtMoney(row.amount ?? row.totalAmount)}
                        </td>

                        <td className="py-3.5 px-5 font-semibold text-emerald-600 whitespace-nowrap">
                          {fmtMoney(row.amountPaid)}
                        </td>

                        <td className="py-3.5 px-5 font-bold text-rose-600 whitespace-nowrap">
                          {fmtMoney(rem)}
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`text-xs font-bold px-3 py-1 rounded-full ${statusBadge(
                              row.paymentStatus
                            )}`}
                          >
                            {row.paymentStatus || 'Paid'}
                          </span>
                        </td>

                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditTarget(row)}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 cursor-pointer"
                            title="Update"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer ml-1.5"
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
              <h3 className="font-extrabold text-slate-900">Record Sale</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Customer (Full Name - Address) *
                </label>
                <select
                  value={form.customerId}
                  onChange={(e) => handleCustomerSelect(e.target.value)}
                  disabled={loadingCustomers}
                  required
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white disabled:bg-slate-100"
                >
                  <option value="">
                    {loadingCustomers
                      ? 'Soo raraya customers...'
                      : customers.length > 0
                        ? 'Select Customer (Full Name - Address)'
                        : 'No customers found'}
                  </option>
                  {customers.map((cust) => (
                    <option key={cust._id} value={cust._id}>
                      {cust.displayName}
                    </option>
                  ))}
                </select>

                {!loadingCustomers && customers.length === 0 && (
                  <p className="text-xs text-rose-500 mt-1">
                    Customers lama helin. Fadlan hubi Customers API.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    value={form.quantity}
                    onChange={(e) => handleChange('quantity', e.target.value)}
                    placeholder="50"
                    required
                    min="1"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Unit Price (USD) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={form.unitPrice}
                    onChange={(e) => handleChange('unitPrice', e.target.value)}
                    placeholder="1.00"
                    required
                    min="0.01"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Payment Status *
                  </label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) => {
                      const nextStatus = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        paymentStatus: nextStatus,
                        amountPaid:
                          nextStatus === 'Paid'
                            ? totalAmount
                            : nextStatus === 'Pending'
                              ? '0'
                              : prev.amountPaid,
                      }));
                    }}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Partial">Partial</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Amount Paid (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={form.paymentStatus !== 'Partial'}
                    value={
                      form.paymentStatus === 'Paid'
                        ? totalAmount
                        : form.paymentStatus === 'Pending'
                          ? '0'
                          : form.amountPaid
                    }
                    onChange={(e) => handleChange('amountPaid', e.target.value)}
                    placeholder="0.00"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100 disabled:text-slate-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Method
                  </label>
                  <select
                    value={form.method}
                    onChange={(e) => handleChange('method', e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="EVC Plus">EVC Plus</option>
                    <option value="Bank">Bank</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => handleChange('date', e.target.value)}
                      required
                      className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Remarks
                </label>
                <input
                  type="text"
                  value={form.remarks}
                  onChange={(e) => handleChange('remarks', e.target.value)}
                  placeholder="Sold in market"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-600">
                  Total Amount: ${totalAmount}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    {submitting ? 'Saving...' : 'Record Sale'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <UpdateSalesModal
        row={editTarget}
        onClose={() => setEditTarget(null)}
        onUpdated={handleUpdatedFromModal}
      />

      <DeleteSalesModal
        row={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeletedFromModal}
      />

      <SalesHistoryModal
        showHistory={showHistory}
        setShowHistory={setShowHistory}
        history={history}
        setHistory={setHistory}
        loading={loadingHistory}
        onRefresh={fetchHistory}
      />
    </div>
  );
}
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
  date: '2026-12-27',
  remarks: 'Sold in market',
};

const STORAGE_KEY = 'freshstock_sales_history_v1';

const toNum = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};

const round2 = (v) => Number(toNum(v, 0).toFixed(2));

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

const getSaleId = (row) => row?._id || row?.id || row?.saleId || '';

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

const resolvePaidAndTotal = (row) => {
  const qty = Math.max(0, toNum(row?.quantity, 0));
  const unitPrice = Math.max(0, toNum(row?.unitPrice, 0));
  const fallbackTotal = round2(qty * unitPrice);

  const required = Math.max(
    0,
    toNum(row?.required ?? row?.amount ?? row?.totalAmount ?? fallbackTotal, 0)
  );
  const rawStatus = row?.status || row?.paymentStatus || 'Paid';
  const rawPaid =
    row?.amountPaid ?? row?.paid ?? row?.paidAmount ?? row?.amount_paid;

  let paid = 0;
  if (rawPaid !== undefined && rawPaid !== null && rawPaid !== '') {
    paid = Math.max(0, Math.min(required, round2(rawPaid)));
  } else if (rawStatus === 'Paid') {
    paid = required;
  } else if (rawStatus === 'Pending' || rawStatus === 'Cancelled') {
    paid = 0;
  }

  const remaining =
    row?.remaining !== undefined && row?.remaining !== null && row?.remaining !== ''
      ? Math.max(0, round2(row.remaining))
      : Math.max(0, round2(required - paid));

  let paymentStatus = rawStatus;
  if (rawStatus !== 'Cancelled' && required > 0) {
    if (paid >= required) paymentStatus = 'Paid';
    else if (paid > 0) paymentStatus = 'Partial';
    else paymentStatus = rawStatus === 'Overdue' ? 'Overdue' : 'Pending';
  }

  return { required, paid, remaining, paymentStatus };
};

const normalizeSaleRow = (row) => {
  const { required, paid, remaining, paymentStatus } = resolvePaidAndTotal(row);
  const id = getSaleId(row);

  return {
    ...row,
    id,
    _id: id,
    invoice: row.invoice || '',
    customer: row.customer || '',
    customerId: row.customerId || null,
    itemName: row.items || row.itemName || 'Avocado',
    itemCode: row.itemCode || row.invoice || 'AVO-01',
    quantity: toNum(row.quantity, 0),
    unitPrice: toNum(row.unitPrice, 0),
    amount: required,
    required,
    totalAmount: required,
    amountPaid: paid,
    paid,
    remaining,
    paymentStatus,
    status: paymentStatus,
    method: row.method || 'Cash',
    date: row.date || row.createdDate || '',
    time: row.time || row.createdTime || row.updateTime || '',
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
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'Paid' | 'Partial' | 'Pending'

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
    const activeRows = history.filter((r) => r.status !== 'Cancelled');
    const totalQuantity = activeRows.reduce(
      (sum, row) => sum + toNum(row.quantity),
      0
    );
    const computedRevenue = activeRows.reduce(
      (sum, row) => sum + resolvePaidAndTotal(row).required,
      0
    );
    const totalRevenue =
      apiStats?.totalSales !== undefined
        ? toNum(apiStats.totalSales, computedRevenue)
        : computedRevenue;

    const totalPaid =
      apiStats?.totalPaid !== undefined
        ? toNum(apiStats.totalPaid)
        : activeRows.reduce((sum, row) => sum + resolvePaidAndTotal(row).paid, 0);

    const totalRemaining =
      apiStats?.totalRemaining !== undefined
        ? toNum(apiStats.totalRemaining)
        : activeRows.reduce(
            (sum, row) => sum + resolvePaidAndTotal(row).remaining,
            0
          );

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
      const { remaining, paymentStatus } = resolvePaidAndTotal(r);
      const isPending =
        remaining > 0 || paymentStatus === 'Pending' || paymentStatus === 'Partial';

      if (tableFilter === 'pending' && !isPending) return false;
      if (statusFilter !== 'all' && paymentStatus !== statusFilter) return false;

      if (!q) return true;
      return [
        r.invoice,
        r.date,
        r.customer,
        r.itemName,
        r.itemCode,
        paymentStatus,
        r.remarks,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [history, search, tableFilter, statusFilter]);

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

    const amount = round2(qty * price);
    let status = form.paymentStatus || 'Paid';
    let paid = computedAmountPaid;

    if (status === 'Partial') {
      if (paid <= 0) {
        setErrorToast(
          'Partial payment wuxuu u baahan yahay Amount Paid (> 0), ama dooro Pending.'
        );
        return;
      }
      if (paid >= amount) {
        paid = amount;
        status = 'Paid';
      }
    }

    const remaining = Math.max(0, round2(amount - paid));

    setSubmitting(true);
    setErrorToast('');

    try {
      const payload = {
        customer: customerLabel,
        customerId: form.customerId,
        quantity: qty,
        unitPrice: price,
        amount,
        amountPaid: paid,
        method: form.method || 'Cash',
        items: form.items || 'Avocado Stock',
        note: noteText,
        status,
      };

      const res = await createSale(payload);
      const created = normalizeSaleRow(
        res?.result || res?.data || { ...payload, id: String(Date.now()) }
      );

      setHistory((prev) => [created, ...prev]);
      setModalOpen(false);
      setSavedToast(
        `Sale recorded: -${qty} avocados (${fmtMoney(amount)}) — Paid ${fmtMoney(paid)}, Rem ${fmtMoney(remaining)}`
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
    const targetId = getSaleId(deletedRow);
    setHistory((prev) => prev.filter((item) => getSaleId(item) !== targetId));
    if (editTarget && getSaleId(editTarget) === targetId) {
      setEditTarget(null);
    }
    setSavedToast('Sale waa la tirtiray.');
    setTimeout(() => setSavedToast(''), 3500);
    await fetchHistory();
  };

  const statusBadge = (status) => {
    if (status === 'Paid') {
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200/70';
    }
    if (status === 'Partial') {
      return 'bg-blue-50 text-blue-700 border border-blue-200/70';
    }
    if (status === 'Overdue' || status === 'Cancelled') {
      return 'bg-rose-50 text-rose-600 border border-rose-200/70';
    }
    return 'bg-amber-50 text-amber-700 border border-amber-200/70';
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
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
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

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-3">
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
                placeholder="Search customer, item..."
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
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
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50/50">
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5">Customer</th>
                    <th className="py-3.5 px-5">Sale &amp; Item Type</th>
                    <th className="py-3.5 px-5">Qty &amp; Unit Price</th>
                    <th className="py-3.5 px-5">Payment Breakdown</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => {
                    const { required, paid, remaining, paymentStatus } =
                      resolvePaidAndTotal(row);
                    const rowId = getSaleId(row);

                    return (
                      <tr
                        key={rowId}
                        className="hover:bg-slate-50/70 transition"
                      >
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-semibold text-slate-800">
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
                            {row.itemName || 'Avocado Stock'}
                          </p>
                          <p className="text-xs text-slate-500">
                            {row.method || 'Cash'} · {row.itemCode || 'AVO-01'}
                          </p>
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <p className="font-bold text-slate-900">
                            {toNum(row.quantity).toLocaleString()} pcs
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
                            Required: {fmtMoney(required)}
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
                            onClick={() => setEditTarget(row)}
                            className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                            title="Update"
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
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white disabled:bg-slate-100"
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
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
                    max={totalAmount}
                    step="any"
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 disabled:text-slate-600"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">
                  Required:{' '}
                  <strong className="text-slate-900">
                    {fmtMoney(totalAmount)}
                  </strong>
                </span>
                <span className="text-emerald-700">
                  Paid: <strong>{fmtMoney(computedAmountPaid)}</strong>
                </span>
                <span className="text-rose-600">
                  Remaining:{' '}
                  <strong>
                    {fmtMoney(
                      Math.max(0, toNum(totalAmount) - computedAmountPaid)
                    )}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Method
                  </label>
                  <select
                    value={form.method}
                    onChange={(e) => handleChange('method', e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Mobile">Mobile</option>
                    <option value="Card">Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => handleChange('date', e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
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
                  {submitting ? 'Saving...' : 'Save Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHistory && (
        <SalesHistoryModal
          open={showHistory}
          onClose={() => setShowHistory(false)}
          history={history}
          onRefresh={fetchHistory}
        />
      )}

      {editTarget && (
        <UpdateSalesModal
          key={getSaleId(editTarget)}
          row={editTarget}
          onClose={() => setEditTarget(null)}
          onUpdated={handleUpdatedFromModal}
        />
      )}

      {deleteTarget && (
        <DeleteSalesModal
          key={getSaleId(deleteTarget)}
          sale={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeletedFromModal}
        />
      )}
    </div>
  );
}
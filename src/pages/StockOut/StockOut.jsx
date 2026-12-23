import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import SalesHistoryModal from './SalesHistoryModal';
import { getStockOut, postStockOut } from '../../api/stockOutApi';
import {
  Plus,
  History,
  Calendar,
  FileCheck2,
  RotateCcw,
  CheckCircle2,
  X,
} from 'lucide-react';

const initialForm = {
  customer: '',
  quantity: '50',
  unitPrice: '1.00',
  date: '2026-12-22',
  remarks: 'Sold in market',
};

const customersList = [
  'Bakaaro Fresh Market',
  'Hodan Supermart',
  'Green Leaf Restaurant',
  'Mogadishu Export Hub',
];

const normalizeStockOutList = (res) => {
  const rawList = Array.isArray(res?.data)
    ? res.data
    : Array.isArray(res?.result)
      ? res.result
      : [];

  return rawList.map((item) => {
    const qty = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    return {
      id: item._id || item.id,
      _id: item._id || item.id,
      itemName: item.itemName || 'Avocado',
      itemCode: item.itemCode || 'AVO-01',
      customer: item.customer || item.customerName || item.note || 'Walk-in Customer',
      quantity: qty,
      unitPrice: unitPrice.toFixed(2),
      totalAmount: Number(item.totalAmount ?? item.totalCost ?? qty * unitPrice).toFixed(2),
      date: item.createdDate || item.date || '',
      remarks: item.note ?? item.remarks ?? '-',
    };
  });
};

export default function StockOut() {
  const [activeTab, setActiveTab] = useState('stock-out');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [form, setForm] = useState(initialForm);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [errorToast, setErrorToast] = useState('');

  const totalAmount = useMemo(() => {
    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    return (qty * price).toFixed(2);
  }, [form.quantity, form.unitPrice]);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await getStockOut('/all-stockout');
      setHistory(normalizeStockOutList(res));
    } catch (err) {
      setErrorToast(err?.message || 'Failed to load sales history');
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setForm({
      customer: '',
      quantity: '',
      unitPrice: '',
      date: '2026-12-22',
      remarks: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    const customerName = form.customer || 'Walk-in Customer';
    const noteText = form.remarks.trim() || 'Sold in market';

    if (qty <= 0 || price <= 0) {
      setErrorToast('Fadlan geli Quantity (>0) iyo Unit Price (>0).');
      return;
    }

    setSubmitting(true);
    setErrorToast('');
    try {
      await postStockOut(
        {
          itemName: 'Avocado',
          itemCode: 'AVO-01',
          customer: customerName,
          quantity: qty,
          unitPrice: price,
          date: form.date,
          note: noteText,
        },
        '/create-stockout'
      );

      await fetchHistory();
      const computedTotal = (qty * price).toFixed(2);
      setSavedToast(`Sale recorded: -${qty} avocados ($${computedTotal})`);
      setTimeout(() => setSavedToast(''), 3500);
    } catch (err) {
      setErrorToast(err?.message || 'Failed to record sale');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenHistory = async () => {
    setShowHistory(true);
    await fetchHistory();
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

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#16a34a] text-white flex items-center justify-center shadow-sm shrink-0">
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#072916] leading-tight">
                Stock Out
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Record avocado sales
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenHistory}
            className="inline-flex items-center gap-2 bg-[#e6f9ed] hover:bg-[#d2f4df] text-[#0f5132] border border-[#b7e9ca] font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition cursor-pointer self-start sm:self-auto"
          >
            <History className="w-4 h-4 text-[#16a34a]" />
            <span>View Sales History</span>
            {history.length > 0 && (
              <span className="ml-1 px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#16a34a] text-white">
                {history.length}
              </span>
            )}
          </button>
        </div>

        {/* Toast Messages */}
        {savedToast && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-[#e6f9ed] border border-[#b7e9ca] text-[#0f5132] text-sm font-medium flex items-center justify-between">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />
              {savedToast}
            </span>
            <button
              type="button"
              onClick={() => setSavedToast('')}
              className="text-gray-500 hover:text-gray-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorToast && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center justify-between">
            <span>{errorToast}</span>
            <button
              type="button"
              onClick={() => setErrorToast('')}
              className="text-red-500 hover:text-red-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-5 md:p-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Avocado Image */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl overflow-hidden border border-gray-200/70 bg-[#f4f7f5] h-72 sm:h-80 lg:h-[360px]">
                <img
                  src="https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=800&q=80"
                  alt="Fresh Avocados in Basket"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Form Fields */}
            <div className="lg:col-span-8 space-y-4">
              {/* Customer */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Customer <span className="text-red-500">*</span>
                </label>
                <select
                  value={form.customer}
                  onChange={(e) => handleChange('customer', e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                >
                  <option value="">Select Customer</option>
                  {customersList.map((cust) => (
                    <option key={cust} value={cust}>
                      {cust}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Quantity <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  value={form.quantity}
                  onChange={(e) => handleChange('quantity', e.target.value)}
                  placeholder="50"
                  className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                />
              </div>

              {/* Unit Price */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Unit Price (USD) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-gray-500 font-semibold">
                    $
                  </span>
                  <input
                    type="number"
                    value={form.unitPrice}
                    onChange={(e) => handleChange('unitPrice', e.target.value)}
                    placeholder="1.00"
                    className="w-full bg-white border border-gray-300 rounded-xl pl-8 pr-3.5 py-2.5 text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                  />
                </div>
              </div>

              {/* Total Amount */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Total Amount
                </label>
                <div className="w-full bg-[#eef2f0] border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm font-extrabold text-gray-900">
                  ${totalAmount}
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => handleChange('date', e.target.value)}
                    className="w-full bg-white border border-gray-300 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                  />
                </div>
              </div>

              {/* Remarks */}
              <div>
                <input
                  type="text"
                  value={form.remarks}
                  onChange={(e) => handleChange('remarks', e.target.value)}
                  placeholder="Sold in market"
                  className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                />
              </div>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="mt-6 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 bg-[#0b6b3a] hover:bg-[#09562e] disabled:opacity-60 text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : 'Record Sale'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 bg-[#e5e7eb] hover:bg-[#d1d5db] disabled:opacity-60 text-gray-800 font-bold text-sm px-5 py-3 rounded-xl transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </form>
      </div>

      {/* Sales History Modal */}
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
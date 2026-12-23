import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import StockInHistoryModal from './StockInHistory';
import { getStockIn, postStockIn } from '../../api/StockInApi';
import { getAllSuppliers } from '../../api/suppliersApi';
import {
  Plus,
  History,
  Calendar,
  Save,
  RotateCcw,
  CheckCircle2,
  X,
} from 'lucide-react';

const initialForm = {
  supplierId: '',
  itemCode: 'AVO-01',
  quantity: '100',
  unitPrice: '1.00',
  date: '2026-12-23',
  remarks: 'Fresh avocados from farm',
};

const normalizeStockIn = (item) => {
  const qty = Number(item.quantity) || 0;
  const unitPrice = Number(item.unitPrice) || 0;
  const supplierLabel =
    item.supplierName ||
    item.supplier ||
    (item.supplierId && typeof item.supplierId === 'object'
      ? item.supplierId.companyName || item.supplierId.fullname
      : '') ||
    item.itemName ||
    'Supplier';

  return {
    id: item._id || item.id || Date.now(),
    _id: item._id || item.id,
    itemName: item.itemName || 'Avocado',
    itemCode: item.itemCode || 'AVO-01',
    supplier: supplierLabel,
    quantity: qty,
    unitPrice: unitPrice.toFixed(2),
    totalAmount: Number(item.totalAmount ?? qty * unitPrice).toFixed(2),
    date: item.createdDate || item.date || '',
    remarks: item.note ?? item.remarks ?? '-',
  };
};

export default function StockIn() {
  const [activeTab, setActiveTab] = useState('stock-in');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [form, setForm] = useState(initialForm);
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savedToast, setSavedToast] = useState('');

  const loadSuppliers = useCallback(async () => {
    setLoadingSuppliers(true);
    try {
      const list = await getAllSuppliers();
      setSuppliers(Array.isArray(list) ? list : []);
    } catch {
      setSuppliers([]);
    } finally {
      setLoadingSuppliers(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getStockIn('/all-stockin');
      const rawList = Array.isArray(res?.data) ? res.data : [];
      setHistory(rawList.map(normalizeStockIn));
    } catch {
      // ignore fetch errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers();
    loadHistory();
  }, [loadSuppliers, loadHistory]);

  const totalAmount = useMemo(() => {
    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    return (qty * price).toFixed(2);
  }, [form.quantity, form.unitPrice]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setForm({
      supplierId: '',
      itemCode: 'AVO-01',
      quantity: '',
      unitPrice: '',
      date: '2026-12-23',
      remarks: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;

    if (!form.supplierId || qty <= 0 || price <= 0) {
      setSavedToast('Fadlan dooro Supplier, Quantity iyo Unit Price.');
      setTimeout(() => setSavedToast(''), 3000);
      return;
    }

    const selectedSupplier = suppliers.find(
      (s) => String(s._id || s.id) === String(form.supplierId)
    );
    const supplierLabel =
      selectedSupplier?.companyName || selectedSupplier?.fullname || '';

    setSubmitting(true);
    try {
      await postStockIn(
        {
          itemName: 'Avocado',
          itemCode: (form.itemCode || 'AVO-01').trim(),
          category: 'Fruits',
          unit: 'pcs',
          supplierId: form.supplierId,
          supplierName: supplierLabel,
          supplier: supplierLabel,
          quantity: qty,
          unitPrice: price,
          createdDate: form.date,
          note: form.remarks.trim() || '-',
          status: 'Completed',
        },
        '/create-stockin'
      );
      setSavedToast(`Stock In saved: +${qty} avocados ($${totalAmount})`);
      await loadHistory();
    } catch (err) {
      setSavedToast(`Error: ${err.message || 'Failed to save'}`);
    } finally {
      setSubmitting(false);
      setTimeout(() => setSavedToast(''), 3500);
    }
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
                Stock In
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Add new avocado stock
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              loadHistory();
              setShowHistory(true);
            }}
            className="inline-flex items-center gap-2 bg-[#e6f9ed] hover:bg-[#d2f4df] text-[#0f5132] border border-[#b7e9ca] font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition cursor-pointer self-start sm:self-auto"
          >
            <History className="w-4 h-4 text-[#16a34a]" />
            <span>View Stock In History</span>
            {history.length > 0 && (
              <span className="ml-1 px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#16a34a] text-white">
                {history.length}
              </span>
            )}
          </button>
        </div>

        {/* Toast Message */}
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

        {/* Main Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-5 md:p-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Avocado Image */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl overflow-hidden border border-gray-200/70 bg-[#f4f7f5] h-72 sm:h-80 lg:h-[340px]">
                <img
                  src="https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=800&q=80"
                  alt="Fresh Avocados"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Form Fields */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Supplier */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Supplier <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.supplierId}
                    onChange={(e) => handleChange('supplierId', e.target.value)}
                    disabled={loadingSuppliers}
                    className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a] disabled:opacity-60"
                  >
                    <option value="">
                      {loadingSuppliers ? 'Loading suppliers...' : 'Select Supplier'}
                    </option>
                    {suppliers.map((sup) => {
                      const id = sup._id || sup.id;
                      const label = sup.companyName
                        ? `${sup.companyName} — ${sup.fullname || ''}`
                        : sup.fullname || 'Supplier';
                      return (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Item Code */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Item Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.itemCode}
                    onChange={(e) => handleChange('itemCode', e.target.value)}
                    placeholder="AVO-01"
                    className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                  />
                </div>

                {/* Quantity */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.quantity}
                    onChange={(e) => handleChange('quantity', e.target.value)}
                    placeholder="100"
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
                      min="0"
                      step="0.01"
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
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  Remarks
                </label>
                <textarea
                  rows={3}
                  value={form.remarks}
                  onChange={(e) => handleChange('remarks', e.target.value)}
                  placeholder="Fresh avocados from farm"
                  className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a] resize-none"
                />
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-6 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 bg-[#f0fdf4] border border-[#dcfce7] text-[#15803d] rounded-xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span>Stock will be added automatically to database!</span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 bg-[#0b6b3a] hover:bg-[#09562e] disabled:opacity-60 text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{submitting ? 'Saving...' : 'Save Stock In'}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 bg-[#e5e7eb] hover:bg-[#d1d5db] text-gray-800 font-bold text-sm px-5 py-3 rounded-xl transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Stock In History Modal */}
      <StockInHistoryModal
        showHistory={showHistory}
        setShowHistory={setShowHistory}
        history={history}
        setHistory={setHistory}
        loading={loading}
      />
    </div>
  );
}
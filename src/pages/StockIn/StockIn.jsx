import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import StockInHistoryModal from './StockInHistory';
import { getStockIn, postStockIn } from '../../api/StockInApi';
import { getAllSuppliers } from '../../api/suppliersApi';
import { getAllCategories } from '../../api/categoriesApi';
import {
  Plus,
  History,
  Calendar,
  Save,
  RotateCcw,
  CheckCircle2,
  X,
  Search,
  RefreshCw,
} from 'lucide-react';

const initialForm = {
  supplierId: '',
  categoryId: '',
  category: '',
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
    category: item.category || 'Fruits',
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
  const [categories, setCategories] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const [search, setSearch] = useState('');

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

  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const list = await getAllCategories();
      const valid = (Array.isArray(list) ? list : []).filter(
        (cat) => (cat?._id || cat?.id) && cat?.name
      );
      setCategories(valid);
    } catch {
      setCategories([]);
    } finally {
      setLoadingCategories(false);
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
    loadCategories();
    loadHistory();
  }, [loadSuppliers, loadCategories, loadHistory]);

  const totalAmount = useMemo(() => {
    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    return (qty * price).toFixed(2);
  }, [form.quantity, form.unitPrice]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter((row) =>
      [
        row.date,
        row.supplier,
        row.category,
        row.itemName,
        row.itemCode,
        row.remarks,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [history, search]);

  const listStats = useMemo(() => {
    const totalQty = filteredHistory.reduce(
      (sum, row) => sum + (Number(row.quantity) || 0),
      0
    );
    const totalValue = filteredHistory.reduce(
      (sum, row) => sum + (Number(row.totalAmount) || 0),
      0
    );
    return { totalQty, totalValue };
  }, [filteredHistory]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleCategorySelect = (selectedId) => {
    const found = categories.find(
      (cat) => String(cat._id || cat.id) === String(selectedId)
    );
    if (!found) {
      setForm((prev) => ({ ...prev, categoryId: '', category: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      categoryId: found._id || found.id,
      category: found.name,
    }));
  };

  const handleReset = () => {
    setForm({
      supplierId: '',
      categoryId: '',
      category: '',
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

    if (!form.supplierId || !form.category || qty <= 0 || price <= 0) {
      setSavedToast('Fadlan dooro Supplier, Category, Quantity iyo Unit Price.');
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
          itemName: form.category,
          itemCode: (form.itemCode || 'AVO-01').trim(),
          category: form.category,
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
      setSavedToast(`Stock In saved: +${qty} ${form.category} ($${totalAmount})`);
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

                {/* Category (Small / Large / Type) */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    Category (Small / Large) <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => handleCategorySelect(e.target.value)}
                    disabled={loadingCategories}
                    required
                    className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a] disabled:opacity-60"
                  >
                    <option value="">
                      {loadingCategories
                        ? 'Loading categories...'
                        : categories.length > 0
                          ? 'Select Category (e.g. Small, Large)'
                          : 'No categories found'}
                    </option>
                    {categories.map((cat) => {
                      const id = cat._id || cat.id;
                      return (
                        <option key={id} value={id}>
                          {cat.name}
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
                <div className="sm:col-span-2">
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

        {/* STOCK IN LIST TABLE */}
        <div className="mt-6 bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#072916]">
                Stock In List
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {filteredHistory.length} records · Total Qty:{' '}
                <span className="font-bold text-gray-800">
                  {listStats.totalQty.toLocaleString()} pcs
                </span>{' '}
                · Total Value:{' '}
                <span className="font-bold text-[#16a34a]">
                  ${listStats.totalValue.toFixed(2)}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search supplier, category..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#16a34a]/20 focus:border-[#16a34a]"
                />
              </div>

              <button
                type="button"
                onClick={loadHistory}
                disabled={loading}
                className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-60 shrink-0"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <p className="text-center text-sm text-gray-500 py-10">
                Soo raraya Stock In list...
              </p>
            ) : filteredHistory.length === 0 ? (
              <p className="text-center text-sm text-gray-500 py-10">
                Weli wax Stock In ah lama helin.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-5">Supplier</th>
                    <th className="py-3 px-5">Category / Item</th>
                    <th className="py-3 px-5">Qty</th>
                    <th className="py-3 px-5">Unit Price</th>
                    <th className="py-3 px-5">Total</th>
                    <th className="py-3 px-5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredHistory.map((row) => (
                    <tr
                      key={row._id || row.id}
                      className="hover:bg-gray-50/60 transition"
                    >
                      <td className="py-3.5 px-5 text-gray-700 whitespace-nowrap">
                        {row.date || '-'}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-gray-900 whitespace-nowrap">
                        {row.supplier || '-'}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <p className="font-bold text-gray-900">
                          {row.category || row.itemName || 'Avocado'}
                        </p>
                        <p className="text-xs text-gray-400">
                          {row.itemCode || 'AVO-01'}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-[#16a34a] whitespace-nowrap">
                        +{Number(row.quantity).toLocaleString()} pcs
                      </td>
                      <td className="py-3.5 px-5 text-gray-600 whitespace-nowrap">
                        ${row.unitPrice}
                      </td>
                      <td className="py-3.5 px-5 font-extrabold text-gray-900 whitespace-nowrap">
                        ${row.totalAmount}
                      </td>
                      <td className="py-3.5 px-5 text-gray-500 max-w-[220px] truncate">
                        {row.remarks || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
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
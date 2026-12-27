import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import { getStockIn } from '../../api/StockInApi';
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Printer,
  Plus,
  Boxes,
  DollarSign,
  Layers,
} from 'lucide-react';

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

export default function StockInDetails() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('stock-in');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getStockIn('/all-stockin');
      const rawList = Array.isArray(res?.data) ? res.data : [];
      setRecords(rawList.map(normalizeStockIn));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Xogta Stock In lama soo aqrin karin.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter((row) =>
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
  }, [records, search]);

  const stats = useMemo(() => {
    const totalQty = filteredRecords.reduce(
      (sum, row) => sum + (Number(row.quantity) || 0),
      0
    );
    const totalValue = filteredRecords.reduce(
      (sum, row) => sum + (Number(row.totalAmount) || 0),
      0
    );
    const uniqueCategories = new Set(
      filteredRecords.map((row) => row.category || row.itemName).filter(Boolean)
    ).size;

    return {
      count: filteredRecords.length,
      totalQty,
      totalValue,
      uniqueCategories,
    };
  }, [filteredRecords]);

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <div className="print:hidden flex shrink-0">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
      </div>

      <div className="flex-1 bg-[#f8faf9] p-5 md:p-8 overflow-y-auto">
        <div className="print:hidden">
          <Topbar setSidebarOpen={setSidebarOpen} />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/stock-in')}
              className="print:hidden p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
              title="Back to Stock In"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">
                Stock In Details
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                All stock-in entries loaded from database.
              </p>
            </div>
          </div>

          <div className="print:hidden flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadRecords}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            <button
              type="button"
              onClick={() => navigate('/stock-in')}
              className="inline-flex items-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Stock In
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-slate-800 text-white flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Entries</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {stats.count}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Qty</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {stats.totalQty.toLocaleString()} pcs
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Total Value</p>
              <p className="text-2xl font-extrabold text-slate-900">
                ${stats.totalValue.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Categories</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {stats.uniqueCategories}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="print:hidden px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold text-[#072916]">
              Stock In Records
            </h3>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search supplier, category, code..."
                className="w-full pl-10 pr-3.5 py-2 text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <p className="text-center text-sm text-slate-500 py-10">
                Soo raraya Stock In Details...
              </p>
            ) : filteredRecords.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-10">
                Weli wax Stock In ah lama helin.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5">Supplier</th>
                    <th className="py-3.5 px-5">Category / Item</th>
                    <th className="py-3.5 px-5">Qty</th>
                    <th className="py-3.5 px-5">Unit Price</th>
                    <th className="py-3.5 px-5">Total</th>
                    <th className="py-3.5 px-5">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((row) => (
                    <tr
                      key={row._id || row.id}
                      className="hover:bg-slate-50/70 transition"
                    >
                      <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                        {row.date || '-'}
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                        {row.supplier || '-'}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <p className="font-bold text-slate-900">
                          {row.category || row.itemName || 'Avocado'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {row.itemCode || 'AVO-01'}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-[#16a34a] whitespace-nowrap">
                        +{Number(row.quantity).toLocaleString()} pcs
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 whitespace-nowrap">
                        ${row.unitPrice}
                      </td>
                      <td className="py-3.5 px-5 font-extrabold text-slate-900 whitespace-nowrap">
                        ${row.totalAmount}
                      </td>
                      <td className="py-3.5 px-5 text-slate-500 max-w-[220px] truncate">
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
    </div>
  );
}
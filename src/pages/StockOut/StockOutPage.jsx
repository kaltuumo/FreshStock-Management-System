import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PackageMinus,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Search,
  Boxes,
  BarChart3,
  Package,
  CheckCircle2,
  Eye,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import stockOutApi from '../../api/stockOutApi';
import AddStockOutModal from './AddStockOutModal';
import UpdateStockOutModal from './UpdateStockOutModal';
import StockOutDetailsModal from './StockOutDetailsModal';
import DeleteStockOutModal from './DeleteStockOutModal';
import {
  STOCK_OUT_REASONS,
  computeStats,
  extractList,
  getRowDate,
  getStatusStyle,
  normalizeStatus,
  toNum,
} from './stockOutHelpers';

function StatCard({ title, value, subtitle, icon: Icon, iconBg }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center gap-3.5">
      <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-white ${iconBg}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500">{title}</p>
        <h3 className="text-xl font-extrabold text-slate-900 leading-tight">{value}</h3>
        <p className="text-[11px] text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
}

export default function StockOutPage() {
  const [activeTab, setActiveTab] = useState('stock-out');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('all');
  const [reasonFilter, setReasonFilter] = useState('all');

  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [detailsTarget, setDetailsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response =
        filterMode === 'pending'
          ? await stockOutApi.getPending()
          : await stockOutApi.getAll();
      setRows(extractList(response));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to load Stock Out data.');
    } finally {
      setLoading(false);
    }
  }, [filterMode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => computeStats(rows), [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      const status = normalizeStatus(row);
      if (filterMode === 'pending' && status !== 'Pending') return false;
      if (reasonFilter !== 'all' && (row.reason || 'Other') !== reasonFilter) return false;
      if (!q) return true;

      return [row.itemName, row.itemCode, row.reason, row.note, status]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [rows, search, filterMode, reasonFilter]);

  const handleDeleted = async (deletedRow) => {
    const deletedId = deletedRow?._id || deletedRow?.id;
    setRows((prev) => prev.filter((item) => (item._id || item.id) !== deletedId));
    setDeleteTarget(null);
    showToast('Stock Out record waa la tirtiray.');
    await loadData();
  };

  return (
    <div className="min-h-screen flex bg-[#eef3f9]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <main className="flex-1 min-w-0 bg-[#eef3f9] p-5 md:p-7 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-sm">
              <PackageMinus className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Stock Out</h1>
              <p className="text-xs text-slate-500">Manage outgoing stock from your inventory</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Stock Out
          </button>
        </div>

        {toast && (
          <div className="mb-4 flex items-center justify-between bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-semibold">
            <span className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast('')}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center justify-between bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 rounded-xl text-xs font-semibold">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </span>
            <button type="button" onClick={() => setError('')}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4 STAT CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Total Quantity"
            value={stats.totalQuantity.toLocaleString()}
            subtitle="Items"
            icon={Boxes}
            iconBg="bg-violet-500"
          />
          <StatCard
            title="Total Records"
            value={stats.totalRecords.toLocaleString()}
            subtitle="Stock Out"
            icon={BarChart3}
            iconBg="bg-emerald-500"
          />
          <StatCard
            title="Reasons"
            value={stats.reasonsCount.toLocaleString()}
            subtitle="Different Reasons"
            icon={Package}
            iconBg="bg-orange-400"
          />
          <StatCard
            title="Latest Date"
            value={stats.latestDate}
            subtitle="Latest"
            icon={CheckCircle2}
            iconBg="bg-teal-500"
          />
        </div>

        {/* FILTERS + TABLE */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold ${
                  filterMode === 'all' ? 'bg-blue-600 text-white' : 'text-slate-600'
                }`}
              >
                All Stock Out
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('pending')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold ${
                  filterMode === 'pending' ? 'bg-blue-600 text-white' : 'text-slate-600'
                }`}
              >
                Pending Balance
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={reasonFilter}
                onChange={(e) => setReasonFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white outline-none"
              >
                <option value="all">All Reasons</option>
                {STOCK_OUT_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="button"
                onClick={loadData}
                disabled={loading}
                className="inline-flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs font-bold text-slate-700 border-b border-slate-200">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Unit</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Note</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      Loading...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-400">
                      No Stock Out records found.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row, idx) => {
                    const status = normalizeStatus(row);
                    return (
                      <tr key={row._id || row.id || idx} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                          {getRowDate(row)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {row.itemName}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{row.itemCode}</td>
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {toNum(row.quantity).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{row.unit || 'pcs'}</td>
                        <td className="py-3 px-4 text-slate-700">{row.reason || 'Other'}</td>
                        <td className="py-3 px-4 text-slate-600 max-w-[180px] truncate">
                          {row.note || '-'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-3 py-0.5 rounded-full border text-[11px] font-bold ${getStatusStyle(
                              status
                            )}`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailsTarget(row)}
                              title="Details"
                              className="w-7 h-7 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditTarget(row)}
                              title="Edit"
                              className="w-7 h-7 rounded-lg bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(row)}
                              title="Delete"
                              className="w-7 h-7 rounded-lg bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODALS */}
        <AddStockOutModal
          open={addOpen}
          onClose={() => setAddOpen(false)}
          onCreated={async () => {
            showToast('Stock Out si guul leh ayaa loo diiwaangeliyey.');
            await loadData();
          }}
        />

        <UpdateStockOutModal
          row={editTarget}
          onClose={() => setEditTarget(null)}
          onUpdated={async () => {
            showToast('Stock Out si guul leh ayaa loo cusbooneysiiyey.');
            await loadData();
          }}
        />

        <StockOutDetailsModal
          row={detailsTarget}
          onClose={() => setDetailsTarget(null)}
        />

        <DeleteStockOutModal
          row={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={handleDeleted}
        />
      </main>
    </div>
  );
}
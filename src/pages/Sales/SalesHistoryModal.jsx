import React, { useMemo, useState } from 'react';
import { History, X, Pencil, Trash2, Search, RefreshCw, Boxes, DollarSign } from 'lucide-react';
import { getSales } from '../../api/salesApi';
import UpdateSalesModal from './UpdateSalesModal';
import DeleteSalesModal from './DeleteSalesModal';

const getCustomerName = (item) => {
  if (item.customerName) return item.customerName;
  if (item.customer && typeof item.customer === 'string') return item.customer;
  if (item.customer && typeof item.customer === 'object') {
    return item.customer.name || item.customer.customerName || item.customer.shopName;
  }
  if (item.customerId && typeof item.customerId === 'object') {
    return (
      item.customerId.name ||
      item.customerId.customerName ||
      item.customerId.shopName ||
      item.customerId.businessName
    );
  }
  return item.note || 'Walk-in Customer';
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

export default function SalesHistoryModal({
  showHistory,
  setShowHistory,
  history,
  setHistory,
  loading = false,
  onRefresh,
  onHistoryChange,
}) {
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState('');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  if (!showHistory) return null;

  const totalHistoryQty = history.reduce(
    (sum, row) => sum + (Number(row.quantity) || 0),
    0
  );

  const totalRevenue = history.reduce(
    (sum, row) => sum + (Number(row.totalAmount) || 0),
    0
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return history;
    return history.filter((r) =>
      [r.date, r.customer, r.itemName, r.itemCode, r.paymentStatus, r.remarks]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [history, search]);

  const refreshList = async () => {
    if (onRefresh) {
      await onRefresh();
      return;
    }
    const res = await getSales('/all-sales');
    const rawList = Array.isArray(res?.data) ? res.data : [];
    const normalized = rawList.map((item) => {
      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      return {
        id: item._id || item.id,
        _id: item._id || item.id,
        customerId:
          typeof item.customerId === 'object' ? item.customerId?._id : item.customerId || null,
        itemName: item.itemName || 'Avocado',
        itemCode: item.itemCode || 'AVO-01',
        customer: getCustomerName(item),
        quantity: qty,
        unitPrice: unitPrice.toFixed(2),
        totalAmount: Number(item.totalAmount ?? item.totalCost ?? qty * unitPrice).toFixed(2),
        paymentStatus: item.paymentStatus || 'Paid',
        amountPaid: item.amountPaid ?? qty * unitPrice,
        date: item.createdDate || item.date || '',
        remarks: item.note ?? item.remarks ?? '-',
      };
    });
    setHistory(normalized);
    if (onHistoryChange) onHistoryChange(normalized);
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    setActionError('');
    try {
      await refreshList();
    } catch (err) {
      setActionError(err?.response?.data?.message || err?.message || 'Refresh failed');
    } finally {
      setRefreshing(false);
    }
  };

  const statusBadge = (status) => {
    if (status === 'Paid') return 'bg-emerald-100 text-emerald-800';
    if (status === 'Partial') return 'bg-amber-100 text-amber-800';
    return 'bg-rose-100 text-rose-800';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-[#f8faf9] rounded-2xl border border-slate-200 w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                Sales History
              </h3>
              <p className="text-xs text-slate-500">
                Outgoing sales records, quantities, totals, and actions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loading || refreshing}
              className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs px-3 py-2 rounded-xl cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading || refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setEditTarget(null);
                setDeleteTarget(null);
                setActionError('');
                setShowHistory(false);
              }}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Quantity</p>
                <p className="text-xl font-extrabold text-slate-900">
                  {totalHistoryQty.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Total Revenue</p>
                <p className="text-xl font-extrabold text-slate-900">
                  {fmtMoney(totalRevenue)}
                </p>
              </div>
            </div>
          </div>

          {actionError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-700">
              {actionError}
            </div>
          )}

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-600">
                Records: {filteredRows.length}
              </span>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customer, item, status..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              {loading ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  Soo raraya xogta Sales History...
                </p>
              ) : filteredRows.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  Weli wax Sales History ah lama kaydin.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500 bg-slate-50/70">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Qty</th>
                      <th className="py-3 px-4">Unit Price</th>
                      <th className="py-3 px-4">Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-slate-100 hover:bg-slate-50/60"
                      >
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {row.customer || 'Walk-in Customer'}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                          {toNum(row.quantity).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {fmtMoney(row.unitPrice)}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {fmtMoney(row.totalAmount)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${statusBadge(
                              row.paymentStatus
                            )}`}
                          >
                            {row.paymentStatus || 'Paid'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setActionError('');
                              setEditTarget(row);
                            }}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 cursor-pointer"
                            title="Update"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionError('');
                              setDeleteTarget(row);
                            }}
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
      </div>

      <UpdateSalesModal
        row={editTarget}
        onClose={() => setEditTarget(null)}
        onUpdated={refreshList}
      />

      <DeleteSalesModal
        row={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={async (deletedRow) => {
          if (editTarget?.id === deletedRow.id) setEditTarget(null);
          await refreshList();
        }}
      />
    </div>
  );
}
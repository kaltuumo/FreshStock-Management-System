import React, { useState } from 'react';
import { History, X, Pencil, Trash2 } from 'lucide-react';
import { getStockOut } from '../../api/stockOutApi';
import UpdateStockOutModal from './UpdateStockOutModal';
import DeleteStockOutModal from './DeleteStockOutModal';

// Helper: Ka soo saar magaca customer-ka si kasta oo backend-ku u soo diro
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

export default function SalesHistoryModal({
  showHistory,
  setShowHistory,
  history,
  setHistory,
  loading = false,
  onRefresh,
}) {
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionError, setActionError] = useState('');

  if (!showHistory) return null;

  const refreshList = async () => {
    if (onRefresh) {
      await onRefresh();
      return;
    }
    const res = await getStockOut('/all-stockout');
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
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-3xl overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <History className="w-4 h-4 text-[#16a34a]" />
            Sales History
          </h3>
          <button
            type="button"
            onClick={() => {
              setEditTarget(null);
              setDeleteTarget(null);
              setActionError('');
              setShowHistory(false);
            }}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-96 overflow-y-auto">
          {actionError && (
            <p className="mb-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {actionError}
            </p>
          )}

          {loading ? (
            <p className="text-sm text-gray-500 text-center py-8">
              Soo raraya xogta Sales History...
            </p>
          ) : history.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              Weli wax Sales History ah lama kaydin.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Qty</th>
                  <th className="py-2 pr-3">Unit</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.id} className="border-b border-gray-100">
                    <td className="py-2.5 pr-3 text-gray-700">{row.date}</td>
                    <td className="py-2.5 pr-3 font-semibold text-gray-900">
                      {row.customer || 'Walk-in Customer'}
                    </td>
                    <td className="py-2.5 pr-3 text-gray-800">{row.quantity}</td>
                    <td className="py-2.5 pr-3 text-gray-700">${row.unitPrice}</td>
                    <td className="py-2.5 pr-3 font-bold text-[#15803d]">
                      ${row.totalAmount}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setActionError('');
                            setEditTarget(row);
                          }}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-blue-600 cursor-pointer"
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
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <UpdateStockOutModal
        row={editTarget}
        onClose={() => setEditTarget(null)}
        onUpdated={refreshList}
      />

      <DeleteStockOutModal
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
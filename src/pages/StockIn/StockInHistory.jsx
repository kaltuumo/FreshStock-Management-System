import React, { useState } from 'react';
import { History, X } from 'lucide-react';
import { getStockIn } from '../../api/StockInApi';
import {
  EditStockHistoryAction,
  EditStockHistoryCells,
} from './EditStockHistory';
import DeleteStockHistoryAction from './DeleteStockHistory';

export default function StockInHistoryModal({
  showHistory,
  setShowHistory,
  history,
  setHistory,
  loading = false,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({
    quantity: '',
    unitPrice: '',
    supplier: '',
  });
  const [actionError, setActionError] = useState('');

  if (!showHistory) return null;

  const refreshHistory = async () => {
    const res = await getStockIn('/all-stockin');
    const rawList = Array.isArray(res?.data) ? res.data : [];
    const normalized = rawList.map((item) => {
      const qty = Number(item.quantity) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      return {
        id: item._id || item.id,
        _id: item._id || item.id,
        itemName: item.itemName || 'Avocado',
        itemCode: item.itemCode || 'AVO-01',
        category: item.category || 'Fruits',
        unit: item.unit || 'pcs',
        status: item.status === 'Pending' ? 'Pending' : 'Completed',
        supplier: item.note || item.supplier || item.itemName || 'Supplier',
        quantity: qty,
        unitPrice: unitPrice.toFixed(2),
        totalAmount: Number(item.totalAmount ?? qty * unitPrice).toFixed(2),
        date: item.createdDate || item.date || '',
        remarks: item.note ?? item.remarks ?? '-',
      };
    });
    setHistory(normalized);
  };

  const startEdit = (row) => {
    setActionError('');
    setEditingId(row.id);
    setEditValues({
      quantity: String(row.quantity),
      unitPrice: String(row.unitPrice),
      supplier: row.supplier || row.itemName || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const handleDeleted = async (row) => {
    await refreshHistory();
    if (editingId === row?.id) setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-3xl overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
            <History className="w-4 h-4 text-[#16a34a]" />
            Stock In History
          </h3>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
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
              Soo raraya xogta database-ka...
            </p>
          ) : history.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              Weli wax Stock In ah lama kaydin.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Item / Supplier</th>
                  <th className="py-2 pr-3">Qty</th>
                  <th className="py-2 pr-3">Unit</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => {
                  const isEditing = editingId === row.id;

                  return (
                    <tr key={row.id} className="border-b border-gray-100">
                      <td className="py-2.5 pr-3 text-gray-700">{row.date}</td>

                      {isEditing ? (
                        <EditStockHistoryCells
                          row={row}
                          editValues={editValues}
                          setEditValues={setEditValues}
                        />
                      ) : (
                        <>
                          <td className="py-2.5 pr-3 font-semibold text-gray-900">
                            {row.supplier || row.itemName}
                          </td>
                          <td className="py-2.5 pr-3 text-gray-800">
                            {row.quantity}
                          </td>
                          <td className="py-2.5 pr-3 text-gray-700">
                            ${row.unitPrice}
                          </td>
                          <td className="py-2.5 pr-3 font-bold text-[#15803d]">
                            ${row.totalAmount}
                          </td>
                        </>
                      )}

                      <td className="py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <EditStockHistoryAction
                            row={row}
                            isEditing={isEditing}
                            editValues={editValues}
                            onStartEdit={startEdit}
                            onCancelEdit={cancelEdit}
                            onSaved={refreshHistory}
                            onError={setActionError}
                          />
                          {!isEditing && (
                            <DeleteStockHistoryAction
                              row={row}
                              onDeleted={handleDeleted}
                              onError={setActionError}
                            />
                          )}
                        </div>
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
  );
}
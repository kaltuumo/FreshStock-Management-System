import React, { useState } from 'react';
import { Pencil, Check, X } from 'lucide-react';
import { putStockIn } from '../../api/StockInApi';

export function EditStockHistoryAction({
  row,
  isEditing,
  editValues,
  onStartEdit,
  onCancelEdit,
  onSaved,
  onError,
}) {
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const qty = parseFloat(editValues?.quantity) || 0;
    const price = parseFloat(editValues?.unitPrice) || 0;
    const supplierText = (editValues?.supplier || '').trim();

    if (!supplierText || qty <= 0 || price <= 0) {
      onError?.('Fadlan geli Supplier, Qty (>0) iyo Unit Price (>0).');
      return;
    }

    const docId = row?._id || row?.id;
    if (!docId) {
      onError?.('ID lama helin');
      return;
    }

    setSaving(true);
    onError?.('');
    try {
      await putStockIn(
        {
          itemName: row.itemName || 'Avocado',
          itemCode: row.itemCode || 'AVO-01',
          category: row.category || 'Fruits',
          quantity: qty,
          unitPrice: price,
          unit: row.unit || 'pcs',
          note: supplierText,
          status: row.status === 'Pending' ? 'Pending' : 'Completed',
        },
        `/update-stockin/${docId}`
      );
      await onSaved?.();
      onCancelEdit?.();
    } catch (err) {
      onError?.(err?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={() => onStartEdit?.(row)}
        className="p-1.5 rounded-lg hover:bg-gray-100 text-blue-600 cursor-pointer"
        title="Edit"
      >
        <Pencil className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        disabled={saving}
        onClick={handleSave}
        className="p-1.5 rounded-lg bg-[#e6f9ed] text-[#15803d] hover:bg-[#d2f4df] disabled:opacity-60 cursor-pointer"
        title="Save"
      >
        <Check className="w-4 h-4" />
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={onCancelEdit}
        className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 disabled:opacity-60 cursor-pointer"
        title="Cancel"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function EditStockHistoryCells({ editValues, setEditValues }) {
  const previewTotal = (
    (parseFloat(editValues?.quantity) || 0) *
    (parseFloat(editValues?.unitPrice) || 0)
  ).toFixed(2);

  return (
    <>
      <td className="py-2.5 pr-3 font-semibold text-gray-900">
        <input
          type="text"
          value={editValues?.supplier ?? ''}
          onChange={(e) =>
            setEditValues((prev) => ({ ...prev, supplier: e.target.value }))
          }
          className="border border-gray-300 rounded-lg px-2 py-1 text-xs w-36"
        />
      </td>
      <td className="py-2.5 pr-3 text-gray-800">
        <input
          type="number"
          min="1"
          step="1"
          value={editValues?.quantity ?? ''}
          onChange={(e) =>
            setEditValues((prev) => ({ ...prev, quantity: e.target.value }))
          }
          className="border border-gray-300 rounded-lg px-2 py-1 text-xs w-20"
        />
      </td>
      <td className="py-2.5 pr-3 text-gray-700">
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={editValues?.unitPrice ?? ''}
          onChange={(e) =>
            setEditValues((prev) => ({ ...prev, unitPrice: e.target.value }))
          }
          className="border border-gray-300 rounded-lg px-2 py-1 text-xs w-20"
        />
      </td>
      <td className="py-2.5 pr-3 font-bold text-[#15803d]">${previewTotal}</td>
    </>
  );
}
import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import stockOutApi from '../../api/stockOutApi';

export default function DeleteStockOutModal({ row, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!row) return null;

  const handleDelete = async () => {
    const id = row._id || row.id;
    if (!id) return setError('Stock Out ID lama helin.');

    setDeleting(true);
    setError('');
    try {
      await stockOutApi.remove(id);
      await onDeleted?.(row);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !deleting && onClose()}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0b1f3a] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-rose-400" />
            <h3 className="font-bold text-base">Delete Stock Out</h3>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-semibold mb-3">
              {error}
            </div>
          )}

          <p className="text-sm text-slate-600 mb-4">
            Are you sure you want to delete this Stock Out record?
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-sm">
            <p><span className="text-slate-500">Item:</span> <strong>{row.itemName}</strong></p>
            <p><span className="text-slate-500">Code:</span> <strong>{row.itemCode}</strong></p>
            <p><span className="text-slate-500">Quantity:</span> <strong>{row.quantity} {row.unit || 'pcs'}</strong></p>
            <p><span className="text-slate-500">Reason:</span> <strong>{row.reason || 'Other'}</strong></p>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Delete Record'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
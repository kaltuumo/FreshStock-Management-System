import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { deleteSales } from '../../api/salesApi';

export default function DeleteSalesModal({
  row,
  onClose,
  onDeleted,
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!row) return null;

  const displayTotal = row.totalAmount ?? row.amount ?? 0;

  const handleConfirmDelete = async (e) => {
    e.preventDefault();
    const docId = row?._id || row?.id;
    if (!docId) {
      setError('ID lama helin');
      return;
    }

    setDeleting(true);
    setError('');
    try {
      await deleteSales(docId);
      await onDeleted?.(row);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Delete failed'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4"
      onClick={() => !deleting && onClose()}
    >
      <form
        onSubmit={handleConfirmDelete}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-base">
                Confirm Delete
              </h4>
              <p className="text-xs text-slate-500">
                This action cannot be undone.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-600 disabled:opacity-60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <p className="text-sm font-semibold text-slate-900">
            Are You Sure To Delete This item
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 space-y-1.5">
            <div className="flex justify-between">
              <span className="font-semibold text-slate-500">Customer</span>
              <span className="font-bold text-slate-900">{row.customer}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-slate-500">Qty</span>
              <span className="font-bold text-slate-900">{row.quantity}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold text-slate-500">Total</span>
              <span className="font-bold text-emerald-700">${displayTotal}</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleting}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Yes, Delete'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
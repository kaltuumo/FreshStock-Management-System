import React, { useState } from 'react';
import { Trash2, AlertTriangle, X } from 'lucide-react';
import { deleteStockIn } from '../../api/StockInApi';

export default function DeleteStockHistoryAction({
  row,
  onDeleted,
  onError,
  disabled = false,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openConfirm = () => {
    if (disabled || deleting) return;
    onError?.('');
    setConfirmOpen(true);
  };

  const closeConfirm = () => {
    if (deleting) return;
    setConfirmOpen(false);
  };

  const handleConfirmDelete = async (e) => {
    e.preventDefault();

    const docId = row?._id || row?.id;
    if (!docId) {
      onError?.('ID lama helin');
      setConfirmOpen(false);
      return;
    }

    setDeleting(true);
    onError?.('');
    try {
      await deleteStockIn(`/delete-stockin/${docId}`);
      setConfirmOpen(false);
      await onDeleted?.(row);
    } catch (err) {
      onError?.(err?.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled || deleting}
        onClick={openConfirm}
        className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 disabled:opacity-60 cursor-pointer"
        title="Delete"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4"
          onClick={closeConfirm}
        >
          <form
            onSubmit={handleConfirmDelete}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-gray-200 w-full max-w-md shadow-2xl overflow-hidden text-left whitespace-normal"
          >
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h4 className="font-extrabold text-gray-900 text-sm sm:text-base">
                  Confirm Delete
                </h4>
              </div>
              <button
                type="button"
                onClick={closeConfirm}
                disabled={deleting}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-60 cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-sm font-semibold text-gray-900">
                Are You Sure To Delete This item
              </p>

              <div className="rounded-xl bg-gray-50 border border-gray-200 p-3 text-xs text-gray-700 space-y-1">
                <div>
                  <span className="font-semibold text-gray-900">Item:</span>{' '}
                  {row?.supplier || row?.itemName || 'Stock In'}
                </div>
                <div>
                  <span className="font-semibold text-gray-900">Qty:</span>{' '}
                  {row?.quantity ?? 0} {row?.unit || 'pcs'}
                </div>
                <div>
                  <span className="font-semibold text-gray-900">Total:</span> $
                  {row?.totalAmount ?? '0.00'}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeConfirm}
                  disabled={deleting}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs sm:text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {deleting ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { deleteSupplier } from '../../api/suppliersApi';

export default function DeleteSupplier({
  isOpen,
  onClose,
  supplier,
  onDeleted,
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !supplier) return null;

  const id = supplier._id || supplier.id;
  const label = supplier.fullname || supplier.companyName || 'Supplier';

  const handleConfirmDelete = async () => {
    if (!id) {
      setError('Supplier ID lama helin.');
      return;
    }

    setDeleting(true);
    setError('');
    try {
      await deleteSupplier(id);
      onDeleted?.(id);
      onClose?.();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay tirtiridda supplier-ka.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-sm overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <Trash2 className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-[#072916] text-base">
              Delete Supplier
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <p className="text-sm text-gray-700 leading-relaxed">
            Ma hubtaa inaad tirtirto supplier-ka{' '}
            <span className="font-extrabold text-gray-900">{label}</span>?
            Tallaabadan dib looma celin karo.
          </p>

          <div className="pt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="px-5 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
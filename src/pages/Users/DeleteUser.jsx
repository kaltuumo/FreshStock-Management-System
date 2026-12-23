import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { deleteUser } from '../../api/usersApi'; // U waafaji jidka faylkaaga

export default function DeleteUser({ isOpen, user = null, onClose, onSuccess }) {
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const userId = user?.id || user?._id;

  if (!isOpen || !user) return null;

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setErrorMsg('');
    try {
      await deleteUser(userId);
      onSuccess?.(userId);
      onClose?.();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Waa lagu guul arraysan waayay tirtirista user-ka.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-sm overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#dc2626]">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="font-extrabold text-[#072916] text-base">
              Confirm Delete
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
          <p className="text-sm font-bold text-gray-900">
            Are You Sure to delete
          </p>
          <p className="text-xs text-gray-600">
            User-ka <span className="font-bold text-gray-900">{user.fullname || user.email}</span> ayaa si joogto ah loo tirtirayaa.
          </p>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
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
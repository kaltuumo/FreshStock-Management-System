import React, { useState } from "react";
import { X, Trash2 } from "lucide-react";
import { returnsApi } from "../../api/returnsApi";

export default function DeleteReturn({ item, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!item) return null;

  const itemId = item._id || item.id;

  const handleConfirmDelete = async () => {
    if (!itemId) return;

    try {
      setDeleting(true);
      setErrorMsg("");

      const res = await returnsApi.deleteReturn(itemId);
      if (res?.success) {
        onDeleted?.(itemId);
        onClose?.();
      } else {
        setErrorMsg(res?.message || "Failed to delete return");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || "Error deleting return"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl border border-slate-100">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Delete Return</h2>
              <p className="text-xs text-slate-500">{item.returnNo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-600 mb-4">
          Ma hubtaa inaad tirtirto{" "}
          <span className="font-bold text-slate-900">{item.returnNo}</span> (
          {item.product} - Qty: {item.qty})?
        </p>

        {errorMsg && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirmDelete}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-60 text-white cursor-pointer"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
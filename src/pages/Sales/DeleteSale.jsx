import React, { useState } from "react";
import { X, Trash2 } from "lucide-react";
import { salesApi } from "../../api/salesApi";

export default function DeleteSale({ isOpen, sale, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen || !sale) return null;

  const saleId = sale._id || sale.id;

  const handleDelete = async () => {
    try {
      setDeleting(true);
      setErrorMsg("");

      const res = salesApi.deleteSale
        ? await salesApi.deleteSale(saleId)
        : await salesApi.remove(saleId);

      if (res && res.success === false) {
        setErrorMsg(res.message || "Failed to delete sale");
        return;
      }

      if (typeof onDeleted === "function") {
        await onDeleted(saleId);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || "Failed to delete sale"
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#fafcfb]">
          <h3 className="text-base font-extrabold text-slate-900">
            Delete Sale
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <p className="text-slate-700 leading-relaxed">
            Ma hubtaa inaad tirtirto invoice-kan{" "}
            <span className="font-bold text-slate-950">
              {sale.invoice || saleId}
            </span>{" "}
            ({sale.customer || "Customer"})?
          </p>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-60 text-white font-semibold text-xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{deleting ? "Deleting..." : "Delete"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
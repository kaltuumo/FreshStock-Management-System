import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { stockAdjustmentsApi } from "../../api/stockAdjustmentsApi";

export default function UpdateAdjustment({ item, onClose, onUpdated }) {
  const [formData, setFormData] = useState({
    product: "",
    type: "Increase",
    qty: "",
    reason: "",
    date: "",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (item) {
      setErrorMsg("");
      const qtyNum = Number(item.qty ?? 0);
      setFormData({
        product: item.product || "",
        type: item.type || (qtyNum >= 0 ? "Increase" : "Decrease"),
        qty: Math.abs(qtyNum) || "",
        reason: item.reason || "",
        date: item.date || item.createdDate || "",
        note: item.note || "",
      });
    }
  }, [item]);

  if (!item) return null;

  const itemId = item._id || item.id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const qtyNum = Math.abs(Number(formData.qty));
    if (!itemId || !formData.product.trim() || !qtyNum) return;

    try {
      setSubmitting(true);
      setErrorMsg("");

      const payload = {
        product: formData.product.trim(),
        type: formData.type,
        qty: formData.type === "Decrease" ? -qtyNum : qtyNum,
        reason: formData.reason.trim(),
        date: formData.date.trim(),
        note: formData.note.trim(),
      };

      const res = await stockAdjustmentsApi.updateAdjustment(itemId, payload);
      if (res?.success) {
        onUpdated?.(res.data);
        onClose?.();
      } else {
        setErrorMsg(res?.message || "Failed to update adjustment");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          err.message ||
          "Error updating adjustment"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Update Adjustment
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Product
            </label>
            <input
              type="text"
              required
              value={formData.product}
              onChange={(e) =>
                setFormData({ ...formData, product: e.target.value })
              }
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Type
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value })
                }
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Increase">Increase</option>
                <option value="Decrease">Decrease</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Qty
              </label>
              <input
                type="number"
                min="1"
                required
                value={formData.qty}
                onChange={(e) =>
                  setFormData({ ...formData, qty: e.target.value })
                }
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Reason
              </label>
              <input
                type="text"
                value={formData.reason}
                onChange={(e) =>
                  setFormData({ ...formData, reason: e.target.value })
                }
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Date
              </label>
              <input
                type="text"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Note
            </label>
            <input
              type="text"
              value={formData.note}
              onChange={(e) =>
                setFormData({ ...formData, note: e.target.value })
              }
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white cursor-pointer"
            >
              {submitting ? "Updating..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
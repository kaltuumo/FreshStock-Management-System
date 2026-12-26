import React, { useEffect, useState } from "react";
import { X, Save } from "lucide-react";
import { salesApi } from "../../api/salesApi";

export default function UpdateSale({ isOpen, sale, onClose, onUpdated }) {
  const [customer, setCustomer] = useState("");
  const [items, setItems] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("Cash");
  const [status, setStatus] = useState("Paid");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!sale) return;
    setCustomer(sale.customer || "");
    setItems(sale.items || "");
    setAmount(sale.amount !== undefined ? String(sale.amount) : "");
    setMethod(sale.method || "Cash");
    setStatus(sale.status || "Paid");
    setNote(sale.note || "");
    setErrorMsg("");
  }, [sale]);

  if (!isOpen || !sale) return null;

  const saleId = sale._id || sale.id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customer.trim() || amount === "" || Number.isNaN(Number(amount))) {
      setErrorMsg("Fadlan geli Customer iyo Amount sax ah.");
      return;
    }

    try {
      setSaving(true);
      setErrorMsg("");

      const payload = {
        customer: customer.trim(),
        items: items.trim(),
        amount: Number(amount),
        method,
        status,
        note: note.trim(),
      };

      const res = salesApi.updateSale
        ? await salesApi.updateSale(saleId, payload)
        : await salesApi.update(saleId, payload);

      if (res && res.success === false) {
        setErrorMsg(res.message || "Failed to update sale");
        return;
      }

      if (typeof onUpdated === "function") {
        await onUpdated(res?.data || { ...sale, ...payload });
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || "Failed to update sale"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#fafcfb]">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Update Sale
            </h3>
            <p className="text-xs text-slate-500">
              Invoice: {sale.invoice || saleId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Customer
            </label>
            <input
              type="text"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Cash">Cash</option>
                <option value="Mobile">Mobile</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Items
              </label>
              <input
                type="text"
                value={items}
                onChange={(e) => setItems(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Note
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] disabled:opacity-60 text-white font-semibold text-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
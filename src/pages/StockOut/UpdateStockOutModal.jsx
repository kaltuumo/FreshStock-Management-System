import React, { useEffect, useState } from 'react';
import { Pencil, X, Save } from 'lucide-react';
import stockOutApi from '../../api/stockOutApi';
import {
  EMPTY_FORM,
  STOCK_OUT_REASONS,
  STOCK_OUT_STATUSES,
  normalizeStatus,
  toNum,
} from './stockOutHelpers';

export default function UpdateStockOutModal({ row, onClose, onUpdated }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!row) return;
    setForm({
      itemName: row.itemName || '',
      itemCode: row.itemCode || '',
      reason: row.reason || 'Other',
      quantity: row.quantity ?? '',
      unit: row.unit || 'pcs',
      status: normalizeStatus(row),
      note: row.note || '',
    });
    setError('');
  }, [row]);

  if (!row) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const id = row._id || row.id;
    if (!id) return setError('Stock Out ID lama helin.');

    const quantity = toNum(form.quantity);
    if (!form.itemName.trim()) return setError('Fadlan geli magaca alaabta.');
    if (!form.itemCode.trim()) return setError('Fadlan geli Item Code.');
    if (quantity <= 0) return setError('Quantity waa inuu ka weyn yahay 0.');

    const payload = {
      itemName: form.itemName.trim(),
      itemCode: form.itemCode.trim(),
      reason: form.reason || 'Other',
      quantity,
      unit: form.unit.trim() || 'pcs',
      status: form.status || 'Done',
      note: form.note.trim(),
    };

    setSubmitting(true);
    try {
      await stockOutApi.update(id, payload);
      await onUpdated?.();
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message || err?.message || 'Cusbooneysiintu way fashilantay.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0b1f3a] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-blue-500 text-white flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-base">Update Stock Out</h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-2.5 text-xs font-semibold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Item Name *</label>
              <input
                name="itemName"
                value={form.itemName}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Item Code *</label>
              <input
                name="itemCode"
                value={form.itemCode}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reason *</label>
              <select
                name="reason"
                value={form.reason}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none bg-white focus:border-blue-500"
              >
                {STOCK_OUT_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                step="any"
                name="quantity"
                value={form.quantity}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
              <select
                name="unit"
                value={form.unit}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none bg-white focus:border-blue-500"
              >
                <option value="pcs">pcs</option>
                <option value="box">box</option>
                <option value="kg">kg</option>
                <option value="crate">crate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none bg-white focus:border-blue-500"
              >
                {STOCK_OUT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">Note</label>
              <textarea
                rows={3}
                name="note"
                value={form.note}
                onChange={handleChange}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {submitting ? 'Updating...' : 'Update Stock Out'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
import React, { useEffect, useMemo, useState } from 'react';
import { X, Check } from 'lucide-react';
import { putSales } from '../../api/salesApi';

export default function UpdateSalesModal({
  row,
  onClose,
  onUpdated,
}) {
  const [values, setValues] = useState({
    customer: '',
    quantity: '',
    unitPrice: '',
    status: 'Paid',
    method: 'Cash',
    items: 'Avocado Stock',
    amountPaid: '',
    remarks: '',
  });
  const [isManualAmount, setIsManualAmount] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!row) return;

    const derivedQty = Number(row.quantity ?? 1);
    const derivedUnitPrice =
      row.unitPrice !== undefined && row.unitPrice !== null
        ? Number(row.unitPrice)
        : row.amount
          ? Number(row.amount) / (derivedQty || 1)
          : 0;

    const initialTotal = Number((derivedQty * derivedUnitPrice).toFixed(2));
    const rowAmount = row.amount !== undefined && row.amount !== null ? Number(row.amount) : initialTotal;

    setValues({
      customer: row.customer || '',
      quantity: Number.isFinite(derivedQty) ? String(derivedQty) : '1',
      unitPrice: Number.isFinite(derivedUnitPrice) ? String(derivedUnitPrice) : '0',
      status: row.status || row.paymentStatus || 'Paid',
      method: row.method || 'Cash',
      items: row.items || row.itemName || 'Avocado Stock',
      amountPaid: String(rowAmount),
      remarks:
        row.note && row.note !== '-'
          ? row.note
          : row.remarks && row.remarks !== '-'
            ? row.remarks
            : '',
    });

    // Haddii row.amount uu ka duwan yahay qty * unitPrice marka la furo, u ogolow manual
    setIsManualAmount(Math.abs(rowAmount - initialTotal) > 0.01);
    setError('');
  }, [row]);

  const { qty, price, computedTotal } = useMemo(() => {
    const q = Number(values.quantity);
    const p = Number(values.unitPrice);
    const safeQ = Number.isFinite(q) && q > 0 ? q : 0;
    const safeP = Number.isFinite(p) && p > 0 ? p : 0;
    return {
      qty: safeQ,
      price: safeP,
      computedTotal: Number((safeQ * safeP).toFixed(2)),
    };
  }, [values.quantity, values.unitPrice]);

  if (!row) return null;

  const handleQtyChange = (rawVal) => {
    const nextQ = Number(rawVal);
    const safeNextQ = Number.isFinite(nextQ) && nextQ > 0 ? nextQ : 0;
    const nextTotal = Number((safeNextQ * price).toFixed(2));

    setValues((prev) => ({
      ...prev,
      quantity: rawVal,
      amountPaid: isManualAmount ? prev.amountPaid : String(nextTotal),
    }));
  };

  const handleUnitPriceChange = (rawVal) => {
    const nextP = Number(rawVal);
    const safeNextP = Number.isFinite(nextP) && nextP > 0 ? nextP : 0;
    const nextTotal = Number((qty * safeNextP).toFixed(2));

    setValues((prev) => ({
      ...prev,
      unitPrice: rawVal,
      amountPaid: isManualAmount ? prev.amountPaid : String(nextTotal),
    }));
  };

  const handleAmountChange = (rawVal) => {
    setIsManualAmount(rawVal.trim() !== '');
    setValues((prev) => ({
      ...prev,
      amountPaid: rawVal,
    }));
  };

  const handleRecalculateFromQtyPrice = () => {
    setIsManualAmount(false);
    setValues((prev) => ({
      ...prev,
      amountPaid: String(computedTotal),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const customerName = values.customer.trim();

    if (!customerName || qty <= 0 || price <= 0) {
      setError('Fadlan geli Customer, Qty (>0) iyo Unit Price (>0).');
      return;
    }

    const docId = row?._id || row?.id;
    if (!docId) {
      setError('ID lama helin');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const parsedAmount =
        values.amountPaid === '' ? computedTotal : Number(values.amountPaid);

      const finalAmount = Number.isFinite(parsedAmount) ? parsedAmount : computedTotal;

      const payload = {
        customer: customerName,
        quantity: qty,
        unitPrice: price,
        amount: finalAmount,
        method: ['Cash', 'Mobile', 'Card'].includes(values.method)
          ? values.method
          : 'Cash',
        items: values.items.trim() || 'Fresh Avocado',
        status: ['Paid', 'Partial', 'Pending', 'Cancelled'].includes(values.status)
          ? values.status
          : 'Paid',
        note: values.remarks.trim(),
      };

      const res = await putSales(docId, payload);
      const updatedDoc = res?.result ?? res?.data ?? res;

      await onUpdated?.(updatedDoc);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          'Update failed'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/45 flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-extrabold text-slate-900 text-base">
            Update Sales
          </h4>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 disabled:opacity-60 cursor-pointer"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Customer *
              </label>
              <input
                type="text"
                value={values.customer}
                onChange={(e) =>
                  setValues((p) => ({ ...p, customer: e.target.value }))
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Items
              </label>
              <input
                type="text"
                value={values.items}
                onChange={(e) =>
                  setValues((p) => ({ ...p, items: e.target.value }))
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Quantity (pcs) *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={values.quantity}
                onChange={(e) => handleQtyChange(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Unit Price ($) *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                value={values.unitPrice}
                onChange={(e) => handleUnitPriceChange(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Amount ($)
                </label>
                {isManualAmount && (
                  <button
                    type="button"
                    onClick={handleRecalculateFromQtyPrice}
                    className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Auto
                  </button>
                )}
              </div>
              <input
                type="number"
                min="0"
                step="any"
                value={values.amountPaid}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Payment Status
              </label>
              <select
                value={values.status}
                onChange={(e) =>
                  setValues((p) => ({ ...p, status: e.target.value }))
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Pending">Pending</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                value={values.method}
                onChange={(e) =>
                  setValues((p) => ({ ...p, method: e.target.value }))
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="Cash">Cash</option>
                <option value="Mobile">Mobile</option>
                <option value="Card">Card</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Remarks / Note
            </label>
            <input
              type="text"
              value={values.remarks}
              onChange={(e) =>
                setValues((p) => ({ ...p, remarks: e.target.value }))
              }
              className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-600">
              Preview Total (pcs × 0.5): ${computedTotal.toFixed(2)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold disabled:opacity-60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
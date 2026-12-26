import React, { useEffect, useState } from 'react';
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!row) return;
    const derivedQty = row.quantity ?? 1;
    const derivedUnitPrice =
      row.unitPrice ?? (row.amount ? Number(row.amount) / (Number(derivedQty) || 1) : '');

    setValues({
      customer: row.customer || '',
      quantity: String(derivedQty ?? ''),
      unitPrice: String(derivedUnitPrice ?? ''),
      status: row.status || row.paymentStatus || 'Paid',
      method: row.method || 'Cash',
      items: row.items || row.itemName || 'Avocado Stock',
      amountPaid: String(row.amountPaid ?? row.amount ?? ''),
      remarks:
        row.note && row.note !== '-'
          ? row.note
          : row.remarks && row.remarks !== '-'
            ? row.remarks
            : '',
    });
    setError('');
  }, [row]);

  if (!row) return null;

  const qty = parseFloat(values.quantity) || 0;
  const price = parseFloat(values.unitPrice) || 0;
  const previewTotal = (qty * price).toFixed(2);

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
      const computedAmount =
        values.amountPaid === ''
          ? Number(previewTotal)
          : Number(values.amountPaid);

      const payload = {
        customer: customerName,
        quantity: qty,
        unitPrice: price,
        amount: computedAmount,
        method: ['Cash', 'Mobile', 'Card'].includes(values.method)
          ? values.method
          : 'Cash',
        items: values.items.trim() || 'Avocado Stock',
        status: ['Paid', 'Partial', 'Pending', 'Cancelled'].includes(values.status)
          ? values.status
          : 'Paid',
        note: values.remarks.trim(),
      };

      if (row.customerId) {
        payload.customerId = row.customerId;
      }

      await putSales(docId, payload);
      await onUpdated?.();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Update failed');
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
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={values.quantity}
                onChange={(e) =>
                  setValues((p) => ({ ...p, quantity: e.target.value }))
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Unit Price *
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={values.unitPrice}
                onChange={(e) =>
                  setValues((p) => ({ ...p, unitPrice: e.target.value }))
                }
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Amount ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={values.amountPaid}
                onChange={(e) =>
                  setValues((p) => ({ ...p, amountPaid: e.target.value }))
                }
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
              Preview Total: ${previewTotal}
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
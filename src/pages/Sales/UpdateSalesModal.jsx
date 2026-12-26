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
    paymentStatus: 'Paid',
    amountPaid: '',
    remarks: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!row) return;
    setValues({
      customer: row.customer || '',
      quantity: String(row.quantity ?? ''),
      unitPrice: String(row.unitPrice ?? ''),
      paymentStatus: row.paymentStatus || 'Paid',
      amountPaid: String(row.amountPaid ?? ''),
      remarks: row.remarks && row.remarks !== '-' ? row.remarks : '',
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
      const payload = {
        itemName: row.itemName || 'Avocado',
        itemCode: row.itemCode || 'AVO-01',
        quantity: qty,
        unitPrice: price,
        paymentStatus: values.paymentStatus,
        amountPaid:
          values.amountPaid === ''
            ? Number(previewTotal)
            : Number(values.amountPaid),
        note: values.remarks.trim() || customerName,
      };

      if (row.customerId) {
        payload.customerId = row.customerId;
      }

      await putSales(payload, `/update-sales/${docId}`);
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
      className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-gray-200 w-full max-w-md shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h4 className="font-extrabold text-gray-900 text-sm sm:text-base">
            Update Sales
          </h4>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs sm:text-sm">
          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div>
            <label className="block font-semibold text-gray-700 mb-1">
              Customer
            </label>
            <input
              type="text"
              value={values.customer}
              onChange={(e) =>
                setValues((p) => ({ ...p, customer: e.target.value }))
              }
              className="w-full border border-gray-300 rounded-xl px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Quantity
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={values.quantity}
                onChange={(e) =>
                  setValues((p) => ({ ...p, quantity: e.target.value }))
                }
                className="w-full border border-gray-300 rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Unit Price
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={values.unitPrice}
                onChange={(e) =>
                  setValues((p) => ({ ...p, unitPrice: e.target.value }))
                }
                className="w-full border border-gray-300 rounded-xl px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Payment Status
              </label>
              <select
                value={values.paymentStatus}
                onChange={(e) =>
                  setValues((p) => ({ ...p, paymentStatus: e.target.value }))
                }
                className="w-full border border-gray-300 rounded-xl px-3 py-2 bg-white"
              >
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Amount Paid
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={values.amountPaid}
                onChange={(e) =>
                  setValues((p) => ({ ...p, amountPaid: e.target.value }))
                }
                className="w-full border border-gray-300 rounded-xl px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">
              Remarks / Note
            </label>
            <input
              type="text"
              value={values.remarks}
              onChange={(e) =>
                setValues((p) => ({ ...p, remarks: e.target.value }))
              }
              className="w-full border border-gray-300 rounded-xl px-3 py-2"
            />
          </div>

          <div className="rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 flex items-center justify-between">
            <span className="text-gray-600 font-medium">Preview Total:</span>
            <span className="font-extrabold text-[#15803d]">
              ${previewTotal}
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
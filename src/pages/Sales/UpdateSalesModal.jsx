import React, { useEffect, useMemo, useState } from 'react';
import { X, Check } from 'lucide-react';
import { putSales } from '../../api/salesApi';

const ALLOWED_METHODS = ['Cash', 'Mobile', 'Card'];
const ALLOWED_STATUSES = ['Paid', 'Partial', 'Pending', 'Cancelled'];

const toNum = (val, fb = 0) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fb;
};

const round2 = (val) => Number(toNum(val, 0).toFixed(2));

const normalizeMethod = (rawMethod) => {
  const val = String(rawMethod || 'Cash').trim();
  if (val === 'EVC Plus' || val === 'Bank' || val === 'Mobile Money') {
    return 'Mobile';
  }
  return ALLOWED_METHODS.includes(val) ? val : 'Cash';
};

const normalizeStatus = (rawStatus) => {
  const val = String(rawStatus || 'Paid').trim();
  return ALLOWED_STATUSES.includes(val) ? val : 'Paid';
};

export default function UpdateSalesModal({
  row,
  sale,
  onClose,
  onUpdated,
}) {
  const targetRow = row || sale;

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
    if (!targetRow) return;

    const derivedQty = toNum(targetRow.quantity ?? 1, 1);
    const derivedUnitPrice =
      targetRow.unitPrice !== undefined && targetRow.unitPrice !== null
        ? toNum(targetRow.unitPrice, 0)
        : targetRow.amount
          ? toNum(targetRow.amount, 0) / (derivedQty || 1)
          : 0;

    const initialRequired = round2(derivedQty * derivedUnitPrice);
    const rawStatus = normalizeStatus(targetRow.status || targetRow.paymentStatus);

    const rawPaid =
      targetRow.amountPaid ?? targetRow.paid ?? targetRow.paidAmount;

    let initialPaid = initialRequired;
    if (rawPaid !== undefined && rawPaid !== null && rawPaid !== '') {
      initialPaid = Math.max(0, Math.min(initialRequired, round2(rawPaid)));
    } else if (rawStatus === 'Pending' || rawStatus === 'Cancelled') {
      initialPaid = 0;
    }

    setValues({
      customer: targetRow.customer || '',
      quantity: String(derivedQty),
      unitPrice: String(derivedUnitPrice),
      status: rawStatus,
      method: normalizeMethod(targetRow.method),
      items: targetRow.items || targetRow.itemName || 'Avocado Stock',
      amountPaid: String(initialPaid),
      remarks:
        targetRow.note && targetRow.note !== '-'
          ? targetRow.note
          : targetRow.remarks && targetRow.remarks !== '-'
            ? targetRow.remarks
            : '',
    });

    setIsManualAmount(
      rawStatus === 'Partial' || Math.abs(initialPaid - initialRequired) > 0.01
    );
    setError('');
  }, [targetRow]);

  const { qty, price, computedRequired, computedPaid, computedRemaining } =
    useMemo(() => {
      const q = toNum(values.quantity, 0);
      const p = toNum(values.unitPrice, 0);
      const safeQ = q > 0 ? q : 0;
      const safeP = p > 0 ? p : 0;
      const req = round2(safeQ * safeP);

      let paid = req;
      if (values.status === 'Pending' || values.status === 'Cancelled') {
        paid = 0;
      } else if (values.status === 'Partial') {
        paid = Math.max(0, Math.min(req, round2(values.amountPaid)));
      } else if (isManualAmount && values.amountPaid !== '') {
        paid = Math.max(0, Math.min(req, round2(values.amountPaid)));
      }

      const rem = Math.max(0, round2(req - paid));

      return {
        qty: safeQ,
        price: safeP,
        computedRequired: req,
        computedPaid: paid,
        computedRemaining: rem,
      };
    }, [values.quantity, values.unitPrice, values.status, values.amountPaid, isManualAmount]);

  if (!targetRow) return null;

  const handleQtyChange = (rawVal) => {
    const nextQ = toNum(rawVal, 0);
    const safeNextQ = nextQ > 0 ? nextQ : 0;
    const nextReq = round2(safeNextQ * price);

    setValues((prev) => ({
      ...prev,
      quantity: rawVal,
      amountPaid:
        prev.status === 'Paid' && !isManualAmount
          ? String(nextReq)
          : prev.amountPaid,
    }));
  };

  const handleUnitPriceChange = (rawVal) => {
    const nextP = toNum(rawVal, 0);
    const safeNextP = nextP > 0 ? nextP : 0;
    const nextReq = round2(qty * safeNextP);

    setValues((prev) => ({
      ...prev,
      unitPrice: rawVal,
      amountPaid:
        prev.status === 'Paid' && !isManualAmount
          ? String(nextReq)
          : prev.amountPaid,
    }));
  };

  const handleStatusSelect = (nextStatus) => {
    const normalized = normalizeStatus(nextStatus);
    setValues((prev) => ({
      ...prev,
      status: normalized,
      amountPaid:
        normalized === 'Paid'
          ? String(computedRequired)
          : normalized === 'Pending' || normalized === 'Cancelled'
            ? '0'
            : prev.amountPaid,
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
      status: 'Paid',
      amountPaid: String(computedRequired),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const customerName = values.customer.trim();

    if (!customerName || qty <= 0 || price <= 0) {
      setError('Fadlan geli Customer, Qty (>0) iyo Unit Price (>0).');
      return;
    }

    const docId = targetRow?._id || targetRow?.id || targetRow?.saleId;
    if (!docId) {
      setError('ID lama helin');
      return;
    }

    let finalStatus = normalizeStatus(values.status);
    let finalPaid = computedPaid;

    if (finalStatus === 'Partial') {
      if (finalPaid <= 0) {
        setError(
          'Partial payment wuxuu u baahan yahay Amount Paid (> 0), ama dooro Pending.'
        );
        return;
      }
      if (finalPaid >= computedRequired) {
        finalPaid = computedRequired;
        finalStatus = 'Paid';
      }
    }

    setSaving(true);
    setError('');

    try {
      const payload = {
        customer: customerName,
        quantity: qty,
        unitPrice: price,
        amount: computedRequired,
        amountPaid: finalPaid,
        method: normalizeMethod(values.method),
        items: values.items.trim() || 'Avocado Stock',
        status: finalStatus,
        note: values.remarks.trim() || 'Sales updated',
      };

      const res = await putSales(docId, payload);
      const updatedDoc = res?.result ?? res?.data ?? res;
      await onUpdated?.(updatedDoc);
      onClose?.();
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
      onClick={() => !saving && onClose?.()}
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
                  Amount Paid ($)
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
                max={computedRequired}
                step="any"
                disabled={values.status !== 'Partial'}
                value={
                  values.status === 'Paid'
                    ? computedRequired
                    : values.status === 'Pending' || values.status === 'Cancelled'
                      ? 0
                      : values.amountPaid
                }
                onChange={(e) => handleAmountChange(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:bg-slate-100 disabled:text-slate-600"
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
                onChange={(e) => handleStatusSelect(e.target.value)}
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

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">
              Required:{' '}
              <strong className="text-slate-900">
                ${computedRequired.toFixed(2)}
              </strong>
            </span>
            <span className="text-emerald-700">
              Paid: <strong>${computedPaid.toFixed(2)}</strong>
            </span>
            <span className="text-rose-600">
              Remaining: <strong>${computedRemaining.toFixed(2)}</strong>
            </span>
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

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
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
      </form>
    </div>
  );
}
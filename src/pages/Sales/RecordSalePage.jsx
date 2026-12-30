import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createSale } from '../../api/salesApi';
import { getAllCustomers } from '../../api/customersApi';
import {
  CheckCircle2,
  Save,
  RefreshCw,
  X,
  PackageMinus,
} from 'lucide-react';

const BOX_DEFAULT_PRICE = 50;

const initialForm = {
  customerId: '',
  customer: '',
  unitType: 'pcs', // 'pcs' | 'Box'
  quantity: '50',
  unitPrice: '1.00',
  paymentStatus: 'Paid',
  amountPaid: '',
  method: 'Cash',
  items: 'Avocado Stock',
  date: '2026-12-30',
  remarks: 'Sold in market',
};

const toNum = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};

const round2 = (v) => Number(toNum(v, 0).toFixed(2));

const fmtMoney = (v) =>
  `$${toNum(v, 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getText = (value) => {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  return '';
};

const formatCustomerLabel = (c) => {
  const fullName = [
    c?.fullName,
    c?.fullname,
    c?.full_name,
    c?.customerName,
    c?.customer_name,
    c?.name,
  ].find((v) => getText(v));

  const firstName = getText(c?.firstName);
  const lastName = getText(c?.lastName);
  const name = getText(fullName) || `${firstName} ${lastName}`.trim();

  const address =
    getText(c?.address) ||
    getText(c?.fullAddress) ||
    getText(c?.customerAddress) ||
    getText(c?.location) ||
    getText(c?.city);

  if (name && address) return `${name} - ${address}`;
  return name || address || '';
};

const extractCustomers = (response) => {
  const possibleLists = [
    response,
    response?.data,
    response?.result,
    response?.customers,
    response?.data?.data,
    response?.data?.customers,
    response?.result?.data,
    response?.result?.customers,
  ];
  return possibleLists.find(Array.isArray) || [];
};

export default function RecordSalePage({ onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorToast, setErrorToast] = useState('');
  const [savedToast, setSavedToast] = useState('');

  const totalAmount = useMemo(() => {
    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    const computed = form.unitType === 'Box' ? price : qty * price;
    return Math.max(0, computed).toFixed(2);
  }, [form.quantity, form.unitPrice, form.unitType]);

  const computedAmountPaid = useMemo(() => {
    const total = toNum(totalAmount);
    if (form.paymentStatus === 'Paid') return total;
    if (form.paymentStatus === 'Pending') return 0;
    return Math.max(0, Math.min(total, toNum(form.amountPaid)));
  }, [form.paymentStatus, form.amountPaid, totalAmount]);

  const remainingAmount = useMemo(
    () => Math.max(0, round2(toNum(totalAmount) - computedAmountPaid)),
    [totalAmount, computedAmountPaid]
  );

  const fetchCustomers = useCallback(async () => {
    setLoadingCustomers(true);
    setErrorToast('');
    try {
      const response = await getAllCustomers();
      const list = extractCustomers(response);

      const validCustomers = list
        .filter((customer) => {
          const id = customer?._id || customer?.id;
          const label = formatCustomerLabel(customer);
          return Boolean(id && label);
        })
        .map((customer) => ({
          ...customer,
          _id: customer._id || customer.id,
          displayName: formatCustomerLabel(customer),
        }));

      setCustomers(validCustomers);
    } catch (err) {
      setErrorToast(
        err?.response?.data?.message ||
          err?.message ||
          'Customer-ka lama soo aqrin karin.'
      );
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleUnitTypeChange = (nextUnitType) => {
    setForm((prev) => ({
      ...prev,
      unitType: nextUnitType,
      unitPrice: nextUnitType === 'Box' ? String(BOX_DEFAULT_PRICE) : '1.00',
    }));
  };

  const handleCustomerSelect = (selectedId) => {
    const found = customers.find(
      (c) => String(c._id || c.id) === String(selectedId)
    );
    if (!found) {
      setForm((prev) => ({ ...prev, customerId: '', customer: '' }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      customerId: found._id || found.id,
      customer: formatCustomerLabel(found),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const qty = parseFloat(form.quantity) || 0;
    const price = parseFloat(form.unitPrice) || 0;
    const customerLabel = form.customer.trim();
    const noteText = form.remarks.trim() || 'Sold in market';

    if (!form.customerId || !customerLabel) {
      setErrorToast('Fadlan dooro Customer (Full Name - Address).');
      return;
    }

    if (qty <= 0 || price <= 0) {
      setErrorToast('Fadlan geli Quantity (>0) iyo Price (>0).');
      return;
    }

    const amount = round2(form.unitType === 'Box' ? price : qty * price);
    let status = form.paymentStatus || 'Paid';
    let paid = computedAmountPaid;

    if (status === 'Partial') {
      if (paid <= 0) {
        setErrorToast(
          'Partial payment wuxuu u baahan yahay Amount Paid (> 0), ama dooro Pending.'
        );
        return;
      }
      if (paid >= amount) {
        paid = amount;
        status = 'Paid';
      }
    }

    const remaining = Math.max(0, round2(amount - paid));

    setSubmitting(true);
    setErrorToast('');
    setSavedToast('');

    try {
      const payload = {
        customer: customerLabel,
        customerId: form.customerId,
        unitType: form.unitType,
        quantity: qty,
        unitPrice: price,
        amount,
        amountPaid: paid,
        method: form.method || 'Cash',
        items: form.items || 'Avocado Stock',
        note: noteText,
        status,
      };

      const res = await createSale(payload);
      const created = res?.result || res?.data || payload;

      setSavedToast(
        `Sale recorded: -${qty} ${form.unitType} (${fmtMoney(amount)}) — Paid ${fmtMoney(paid)}, Rem ${fmtMoney(remaining)}`
      );

      if (typeof onCreated === 'function') {
        await onCreated(created, { qty, unitType: form.unitType, amount, paid, remaining });
      }
    } catch (err) {
      setErrorToast(
        err?.response?.data?.message || err?.message || 'Failed to record sale'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <PackageMinus className="w-5 h-5 text-blue-600" />
              Record Sale
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {form.unitType === 'Box'
                ? 'Box mode: Total Amount equals the Box Price.'
                : 'pcs mode: Total Amount equals Quantity × Unit Price.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchCustomers}
              disabled={loadingCustomers}
              className="inline-flex items-center gap-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs px-3 py-1.5 rounded-lg cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingCustomers ? 'animate-spin' : ''}`}
              />
              Customers
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-sm">
          {savedToast && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{savedToast}</span>
            </div>
          )}

          {errorToast && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700 flex items-center justify-between">
              <span>{errorToast}</span>
              <button
                type="button"
                onClick={() => setErrorToast('')}
                className="text-rose-600 hover:text-rose-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Customer (Full Name - Address) *
            </label>
            <select
              value={form.customerId}
              onChange={(e) => handleCustomerSelect(e.target.value)}
              disabled={loadingCustomers}
              required
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white disabled:bg-slate-100"
            >
              <option value="">
                {loadingCustomers
                  ? 'Soo raraya customers...'
                  : customers.length > 0
                    ? 'Select Customer (Full Name - Address)'
                    : 'No customers found'}
              </option>
              {customers.map((cust) => (
                <option key={cust._id} value={cust._id}>
                  {cust.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Unit Type *
              </label>
              <select
                value={form.unitType}
                onChange={(e) => handleUnitTypeChange(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
              >
                <option value="pcs">pcs</option>
                <option value="Box">Box</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Quantity ({form.unitType}) *
              </label>
              <input
                type="number"
                value={form.quantity}
                onChange={(e) => handleChange('quantity', e.target.value)}
                placeholder="50"
                required
                min="1"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {form.unitType === 'Box'
                  ? 'Box Price (USD) *'
                  : 'Unit Price (USD) *'}
              </label>
              <input
                type="number"
                step="any"
                value={form.unitPrice}
                onChange={(e) => handleChange('unitPrice', e.target.value)}
                placeholder={form.unitType === 'Box' ? '50.00' : '1.00'}
                required
                min="0.01"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
              />
            </div>
          </div>

          {form.unitType === 'Box' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                Quick Box Price:
              </span>
              {[50, 100].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleChange('unitPrice', String(preset))}
                  className="px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  ${preset}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Payment Status *
              </label>
              <select
                value={form.paymentStatus}
                onChange={(e) => {
                  const nextStatus = e.target.value;
                  const total = toNum(totalAmount);
                  setForm((prev) => ({
                    ...prev,
                    paymentStatus: nextStatus,
                    amountPaid:
                      nextStatus === 'Paid'
                        ? String(total)
                        : nextStatus === 'Pending'
                          ? '0'
                          : prev.amountPaid,
                  }));
                }}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
              >
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Pending">Pending</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Amount Paid (USD)
              </label>
              <input
                type="number"
                step="any"
                value={
                  form.paymentStatus === 'Paid'
                    ? totalAmount
                    : form.paymentStatus === 'Pending'
                      ? '0'
                      : form.amountPaid
                }
                onChange={(e) => handleChange('amountPaid', e.target.value)}
                disabled={form.paymentStatus !== 'Partial'}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Payment Method
              </label>
              <select
                value={form.method}
                onChange={(e) => handleChange('method', e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="Mobile">Mobile</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Total Amount (USD)
              </label>
              <input
                type="text"
                readOnly
                value={`$${totalAmount}`}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50 font-extrabold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Remaining (USD)
              </label>
              <input
                type="text"
                readOnly
                value={fmtMoney(remainingAmount)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50 font-bold text-rose-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Note
            </label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => handleChange('remarks', e.target.value)}
              placeholder="Sold in market"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Save Sale'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
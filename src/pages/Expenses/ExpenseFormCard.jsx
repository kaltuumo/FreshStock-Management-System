import React, { useState } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import { createExpense } from '../../api/expensesApi';

const initialForm = {
  title: 'Transport to Market',
  category: 'Logistics',
  amount: '120.50',
  paymentMethod: 'EVC Plus',
  note: 'Avocado crates delivery',
  status: 'Paid',
};

const defaultCategories = [
  'Logistics',
  'Packaging',
  'Storage',
  'Utilities',
  'General',
];

const paymentMethods = ['EVC Plus', 'Zaad', 'Sahal', 'Cash', 'Bank Transfer'];
const statuses = ['Paid', 'Active', 'Pending'];

export default function ExpenseFormCard({ categoriesList = [], onSave }) {
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const categories =
    categoriesList.length > 0 ? categoriesList : defaultCategories;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setError('');
    setForm({
      title: '',
      category: '',
      amount: '',
      paymentMethod: 'EVC Plus',
      note: '',
      status: 'Paid',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const parsedAmount = parseFloat(form.amount);
    const title = form.title.trim();
    const category = (form.category || 'General').trim();

    if (!title || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Fadlan geli Title iyo Amount sax ah (ka badan 0).');
      return;
    }

    const payload = {
      title,
      category,
      amount: parsedAmount,
      paymentMethod: form.paymentMethod || 'EVC Plus',
      note: form.note.trim() || '-',
      status: form.status || 'Paid',
    };

    setSubmitting(true);
    try {
      const savedDoc = await createExpense(payload);
      onSave?.(savedDoc);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay kaydinta expense-ka.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-5 md:p-6 mb-6"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Wallet Image */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl overflow-hidden border border-gray-200/70 bg-[#f4f7f5] h-72 sm:h-80 lg:h-[340px]">
            <img
              src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80"
              alt="Business Expenses Wallet"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src =
                  'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&w=800&q=80';
              }}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right Form Fields */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="Transport to Market"
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Amount */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Amount (USD) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-gray-500 font-semibold">
                  $
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.amount}
                  onChange={(e) => handleChange('amount', e.target.value)}
                  placeholder="120.50"
                  className="w-full bg-white border border-gray-300 rounded-xl pl-8 pr-3.5 py-2.5 text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Payment Method
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => handleChange('paymentMethod', e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              >
                {paymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              >
                {statuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {/* Note */}
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Note
              </label>
              <input
                type="text"
                value={form.note}
                onChange={(e) => handleChange('note', e.target.value)}
                placeholder="Avocado crates delivery"
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="mt-6 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-end gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 bg-[#0b6b3a] hover:bg-[#09562e] disabled:opacity-60 text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{submitting ? 'Saving...' : 'Save Expense'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 bg-[#e5e7eb] hover:bg-[#d1d5db] disabled:opacity-60 text-gray-800 font-bold text-sm px-5 py-3 rounded-xl transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset</span>
        </button>
      </div>
    </form>
  );
}
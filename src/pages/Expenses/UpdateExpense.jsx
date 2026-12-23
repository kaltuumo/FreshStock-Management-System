import React, { useEffect, useState } from 'react';
import { SquarePen, Save, X } from 'lucide-react';
import { updateExpense } from '../../api/expensesApi';

const emptyForm = {
  title: '',
  category: '',
  amount: '',
  paymentMethod: 'EVC Plus',
  note: '',
  status: 'Paid',
};

const defaultCategories = [
  'Transport',
  'Packaging & Crates',
  'Storage & Cold Room',
  'Salaries & Labor',
  'Utilities',
  'Marketing',
  'Logistics',
  'Rent',
  'Salaries',
  'General',
];

const paymentMethods = ['EVC Plus', 'Zaad', 'Sahal', 'Cash', 'Bank Transfer'];
const statuses = ['Paid', 'Active', 'Pending'];

export default function UpdateExpense({
  isOpen,
  onClose,
  expense,
  categoriesList = [],
  onUpdated,
}) {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const categories =
    categoriesList.length > 0 ? categoriesList : defaultCategories;

  useEffect(() => {
    if (!isOpen || !expense) return;
    setError('');
    setForm({
      title: expense.title || '',
      category: expense.category || '',
      amount: expense.amount !== undefined ? String(expense.amount) : '',
      paymentMethod: expense.paymentMethod || 'EVC Plus',
      note: expense.note ?? expense.description ?? '',
      status: expense.status || 'Paid',
    });
  }, [isOpen, expense]);

  if (!isOpen || !expense) return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const id = expense._id || expense.id;
    if (!id) {
      setError('Expense ID lama helin.');
      return;
    }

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
      note: form.note.trim(),
      status: form.status || 'Paid',
    };

    setSubmitting(true);
    try {
      const updatedDoc = await updateExpense(id, payload);
      onUpdated?.(updatedDoc);
      onClose?.();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay cusboonaysiinta expense-ka.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-md overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-extrabold text-[#072916] text-base flex items-center gap-2">
            <SquarePen className="w-4 h-4 text-[#2563eb]" />
            Update Expense
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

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
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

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
                  className="w-full bg-white border border-gray-300 rounded-xl pl-8 pr-3.5 py-2.5 text-sm text-gray-900 font-medium outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Payment Method
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => handleChange('paymentMethod', e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              >
                {paymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
              >
                {statuses.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Note
            </label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => handleChange('note', e.target.value)}
              placeholder="Avocado crates delivery"
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-semibold transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{submitting ? 'Updating...' : 'Update Expense'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
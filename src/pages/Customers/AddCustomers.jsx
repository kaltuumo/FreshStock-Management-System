
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  createCustomer,
  updateCustomer,
} from '../../api/customersApi';

const emptyForm = {
  fullname: '',
  phone: '',
  email: '',
  address: '',
  status: 'Active',
};

export default function AddCustomers({
  isOpen,
  onClose,
  editingCustomer,
  onSave,
}) {
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    setError('');

    if (editingCustomer) {
      setForm({
        fullname:
          editingCustomer.fullname ||
          editingCustomer.name ||
          '',
        phone: editingCustomer.phone || '',
        email: editingCustomer.email || '',
        address: editingCustomer.address || '',
        status: editingCustomer.status || 'Active',
      });
    } else {
      setForm(emptyForm);
    }
  }, [isOpen, editingCustomer]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const payload = {
      fullname: form.fullname.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      status: form.status || 'Active',
    };

    if (!payload.fullname) {
      setError('Fadlan geli magaca customer-ka (Full Name).');
      return;
    }

    setSubmitting(true);

    try {
      const customerId =
        editingCustomer?._id || editingCustomer?.id;

      const saved = customerId
        ? await updateCustomer(customerId, payload)
        : await createCustomer(payload);

      onSave?.(saved, Boolean(customerId));

      setForm(emptyForm);
      onClose?.();

    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        'Waa la waayay kaydinta customer-ka.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-md overflow-hidden shadow-xl">

        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-extrabold text-[#072916] text-base">
            {editingCustomer ? 'Edit Customer' : 'Add Customer'}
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">

          {/* Error */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Full Name *
            </label>

            <input
              type="text"
              name="fullname"
              required
              value={form.fullname}
              onChange={handleChange}
              placeholder="Mohamed Ali"
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
            />
          </div>

          {/* Phone and Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Phone
              </label>

              <input
                type="text"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+252615001122"
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-800 mb-1.5">
                Status
              </label>

              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Email
            </label>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="mohamed@gmail.com"
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
            />
          </div>

          {/* Address */}
          <div>
            <label className="block text-xs font-bold text-gray-800 mb-1.5">
              Address
            </label>

            <input
              type="text"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Hodan, Mogadishu"
              className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-[#16a34a]/30 focus:border-[#16a34a]"
            />
          </div>

          {/* Footer */}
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
              className="px-5 py-2.5 rounded-xl bg-[#0b7a3e] hover:bg-[#096232] text-white text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : editingCustomer
                  ? 'Update'
                  : 'Save'}
            </button>

          </div>
        </form>
      </div>
    </div>
  );
}

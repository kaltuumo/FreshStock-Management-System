
import React, { useEffect, useState } from 'react';
import {
  X,
  Users,
  Phone,
  Mail,
  MapPin,
  FileText,
  Calendar,
  SquarePen,
  Trash2,
  Printer,
  Loader2,
} from 'lucide-react';

const API_URL =
  'https://fresh-stock-management-system-api.vercel.app/api/customers/all-customers';

export default function CustomerDetails({
  isOpen,
  customer,
  onClose,
  onEdit,
  onDelete,
}) {
  const [apiCustomer, setApiCustomer] = useState(null);
  const [loading, setLoading] = useState(false);

  const customerId = customer?._id || customer?.id;

  // Fetch customer information from API
  useEffect(() => {
    if (!isOpen || !customer || !customerId) return;

    let isMounted = true;

    const fetchCustomerDetails = async () => {
      try {
        setLoading(true);

        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error('Failed to fetch customer details');
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
          throw new Error('Invalid customer API response');
        }

        const foundCustomer = result.data.find(
          (item) => String(item._id) === String(customerId)
        );

        if (isMounted && foundCustomer) {
          setApiCustomer(foundCustomer);
        }
      } catch (error) {
        console.error('Customer Details Error:', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    setApiCustomer(null);
    fetchCustomerDetails();

    return () => {
      isMounted = false;
    };
  }, [isOpen, customerId]);

  if (!isOpen || !customer) return null;

  // Merge API data with selected customer
  const details = {
    ...customer,
    ...(apiCustomer || {}),
  };

  const fullName = details.fullname || details.name || '-';
  const invoiceNumber = details.invoiceNumber || '-';
  const phone = details.phone || '-';
  const email = details.email || '-';
  const address = details.address || details.location || '-';
  const notes = details.notes || details.note || '-';
  const status = details.status || 'Active';

  const createdAt =
    details.createdDate ||
    details.date ||
    (details.createdAt
      ? String(details.createdAt).slice(0, 10)
      : '-');

  const createdTime = details.createdTime || '-';

  const updatedDate = details.updateDate || '-';
  const updatedTime = details.updateTime || '-';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="customer-details-backdrop fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">

      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }

          .customer-details-backdrop {
            position: static !important;
            inset: auto !important;
            background: #ffffff !important;
            padding: 0 !important;
            display: block !important;
          }

          .customer-details-sheet,
          .customer-details-sheet * {
            visibility: visible !important;
          }

          .customer-details-sheet {
            position: static !important;
            max-width: 100% !important;
            width: 100% !important;
            box-shadow: none !important;
            border: 1px solid #e5e7eb !important;
            overflow: visible !important;
          }

          .customer-details-no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="customer-details-sheet bg-white rounded-2xl border border-gray-200 w-full max-w-xl overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-[#fafcfb]">

          <div className="flex items-center gap-3">

            <div className="w-11 h-11 rounded-2xl bg-[#e6f9ed] border border-[#c6efd5] text-[#16a34a] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" strokeWidth={2.2} />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-[#072916] leading-tight">
                Customer Details
              </h3>

              <p className="text-xs text-gray-500">
                Invoice No: {invoiceNumber}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            className="customer-details-no-print p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-sm">

          {loading && (
            <div className="flex items-center justify-center gap-2 text-[#16a34a] py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-xs font-semibold">
                Loading customer information...
              </span>
            </div>
          )}

          {/* Customer Name and Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">

            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Full Name
              </p>

              <p className="text-xl font-extrabold text-[#0f172a] mt-0.5">
                {fullName}
              </p>
            </div>

            <span
              className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                status === 'Active'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-gray-100 text-gray-700 border border-gray-200'
              }`}
            >
              {status}
            </span>

          </div>

          {/* Invoice Number */}
          <div className="rounded-xl border border-[#c6efd5] bg-[#f0fdf4] p-3.5">

            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
              <FileText className="w-3.5 h-3.5 text-[#16a34a]" />
              <span>Invoice Number</span>
            </div>

            <p className="font-extrabold text-[#0b7a3e] text-base">
              {invoiceNumber}
            </p>

          </div>

          {/* Phone and Email */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Phone className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Phone</span>
              </div>

              <p className="font-bold text-gray-900">
                {phone}
              </p>

            </div>

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Mail className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Email</span>
              </div>

              <p className="font-bold text-gray-900 break-all">
                {email}
              </p>

            </div>

          </div>

          {/* Address */}
          <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
              <MapPin className="w-3.5 h-3.5 text-[#16a34a]" />
              <span>Address</span>
            </div>

            <p className="font-semibold text-gray-800">
              {address}
            </p>

          </div>

          {/* Created Date and Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Calendar className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Created Date</span>
              </div>

              <p className="font-bold text-gray-900">
                {createdAt}
              </p>

            </div>

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Calendar className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Created Time</span>
              </div>

              <p className="font-bold text-gray-900">
                {createdTime}
              </p>

            </div>

          </div>

          {/* Updated Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

              <p className="text-xs font-semibold text-gray-500 mb-1">
                Updated Date
              </p>

              <p className="font-bold text-gray-900">
                {updatedDate}
              </p>

            </div>

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

              <p className="text-xs font-semibold text-gray-500 mb-1">
                Updated Time
              </p>

              <p className="font-bold text-gray-900">
                {updatedTime}
              </p>

            </div>

          </div>

          {/* Notes */}
          <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">

            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
              <FileText className="w-3.5 h-3.5 text-[#16a34a]" />
              <span>Notes</span>
            </div>

            <p className="text-gray-700 leading-relaxed">
              {notes}
            </p>

          </div>

        </div>

        {/* Footer */}
        <div className="customer-details-no-print px-6 py-4 border-t border-gray-100 bg-[#fafcfb] flex flex-wrap items-center justify-between gap-2.5">

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 border border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold text-xs px-3.5 py-2 rounded-xl transition cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <div className="flex items-center gap-2">

            {typeof onEdit === 'function' && (
              <button
                type="button"
                onClick={() => onEdit(details)}
                className="inline-flex items-center gap-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
              >
                <SquarePen className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}

            {typeof onDelete === 'function' && (
              <button
                type="button"
                onClick={() => onDelete(details)}
                className="inline-flex items-center gap-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="bg-[#0b7a3e] hover:bg-[#096232] text-white font-semibold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
            >
              Close
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}

import React from 'react';
import {
  X,
  Users,
  Phone,
  Mail,
  MapPin,
  FileText,
  Calendar,
  Hash,
  SquarePen,
  Trash2,
  Printer,
} from 'lucide-react';

export default function CustomerDetails({
  isOpen,
  customer,
  onClose,
  onEdit,
  onDelete,
}) {
  if (!isOpen || !customer) return null;

  const fullName = customer.fullname || customer.name || '-';
  const phone = customer.phone || '-';
  const email = customer.email || '-';
  const address = customer.address || customer.location || '-';
  const notes = customer.notes || customer.note || '-';
  const status = customer.status || 'Active';
  const createdAt =
    customer.createdDate ||
    customer.date ||
    (customer.createdAt ? String(customer.createdAt).slice(0, 10) : '-');
  const customerId = customer._id || customer.id || '-';

  const fallbackInvoice =
    customerId && customerId !== '-'
      ? `INV-${String(customerId).slice(-6).toUpperCase()}`
      : '-';
  const invoiceNumber =
    customer.invoiceNumber ||
    customer.invoice ||
    customer.invoiceId ||
    fallbackInvoice;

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
          }
          .customer-details-no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="customer-details-sheet bg-white rounded-2xl border border-gray-200 w-full max-w-xl overflow-hidden shadow-xl">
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
              <p className="text-xs text-gray-500">ID: {customerId}</p>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Hash className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Customer Invoice</span>
              </div>
              <p className="font-bold text-gray-900">{invoiceNumber}</p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Calendar className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Created Date</span>
              </div>
              <p className="font-bold text-gray-900">{createdAt}</p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Phone className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Phone</span>
              </div>
              <p className="font-bold text-gray-900">{phone}</p>
            </div>

            <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
                <Mail className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>Email</span>
              </div>
              <p className="font-bold text-gray-900 break-all">{email}</p>
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
              <MapPin className="w-3.5 h-3.5 text-[#16a34a]" />
              <span>Address</span>
            </div>
            <p className="font-semibold text-gray-800">{address}</p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-[#f8faf9] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-1">
              <FileText className="w-3.5 h-3.5 text-[#16a34a]" />
              <span>Notes</span>
            </div>
            <p className="text-gray-700 leading-relaxed">{notes}</p>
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
                onClick={() => onEdit(customer)}
                className="inline-flex items-center gap-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-semibold text-xs px-4 py-2 rounded-xl transition cursor-pointer"
              >
                <SquarePen className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}

            {typeof onDelete === 'function' && (
              <button
                type="button"
                onClick={() => onDelete(customer)}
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
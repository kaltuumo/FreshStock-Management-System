import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import AddCustomers from './AddCustomers';
import UpdateCustomer from './UpdateCustomer';
import DeleteCustomer from './DeleteCustomer';
import CustomerDetails from './CustomerDetails';
import {
  Users,
  Plus,
  Eye,
  SquarePen,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { getAllCustomers } from '../../api/customersApi';

class ModalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Modal error' };
  }

  componentDidCatch(error) {
    console.error('AddCustomers modal error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[999] bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-red-200 max-w-md w-full p-5 shadow-xl">
            <h3 className="text-base font-extrabold text-red-700">
              AddCustomer modal-ka cilad ayaa ku jirta
            </h3>
            <p className="text-xs text-gray-600 mt-2 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onClose?.();
              }}
              className="mt-4 bg-[#0b7a3e] text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Customers() {
  const [activeTab, setActiveTab] = useState('customers');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [updatingCustomer, setUpdatingCustomer] = useState(null);
  const [deletingCustomer, setDeletingCustomer] = useState(null);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllCustomers();
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta Customers-ka ee database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  useEffect(() => {
    setCurrentPage(1);
  }, [pageSize]);

  const handleOpenAdd = () => {
    setViewingCustomer(null);
    setUpdatingCustomer(null);
    setDeletingCustomer(null);
    setIsAddOpen(true);
  };

  const handleCreated = async (savedDoc) => {
    setIsAddOpen(false);
    if (!savedDoc) {
      await fetchCustomers();
      return;
    }
    setCustomers((prev) => [savedDoc, ...prev]);
    setCurrentPage(1);
  };

  const handleUpdated = (updatedDoc) => {
    if (!updatedDoc) {
      fetchCustomers();
      return;
    }
    const updatedId = updatedDoc._id || updatedDoc.id;
    setCustomers((prev) =>
      prev.map((item) =>
        (item._id || item.id) === updatedId ? { ...item, ...updatedDoc } : item
      )
    );
  };

  const handleDeleted = (deletedId) => {
    setCustomers((prev) =>
      prev.filter((item) => (item._id || item.id) !== deletedId)
    );
  };

  const totalPages = Math.max(1, Math.ceil(customers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedCustomers = useMemo(
    () => customers.slice(startIndex, startIndex + pageSize),
    [customers, startIndex, pageSize]
  );

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div className="flex-1 bg-white p-5 md:p-7 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#e6f9ed] border border-[#c6efd5] text-[#16a34a] flex items-center justify-center shrink-0">
              <Users className="w-7 h-7" strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#072916] leading-tight">
                Customers
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Manage customers from database
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-3 py-2.5 text-xs font-bold border border-gray-300 rounded-xl bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0b7a3e]"
            >
              <option value={5}>5 / page</option>
              <option value={8}>8 / page</option>
              <option value={15}>15 / page</option>
              <option value={25}>25 / page</option>
            </select>

            <button
              type="button"
              onClick={fetchCustomers}
              disabled={loading}
              className="inline-flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="relative z-20 inline-flex items-center gap-2 bg-[#0b7a3e] hover:bg-[#096232] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Add Customer</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-800 font-bold bg-[#fafcfb]">
                  <th className="py-3.5 px-5">Invoice #</th>
                  <th className="py-3.5 px-5">Full Name</th>
                  <th className="py-3.5 px-5">Phone</th>
                  <th className="py-3.5 px-5">Email</th>
                  <th className="py-3.5 px-5">Address</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-gray-500 text-sm"
                    >
                      Soo raraya customers-ka database-ka...
                    </td>
                  </tr>
                ) : paginatedCustomers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-gray-500 text-sm"
                    >
                      Weli customer lama darin database-ka.
                    </td>
                  </tr>
                ) : (
                  paginatedCustomers.map((customer, index) => {
                    const id = customer._id || customer.id;
                    const invoiceNumber =
                      customer.invoiceNumber ||
                      customer.invoice ||
                      customer.invoiceId ||
                      '-';

                    return (
                      <tr
                        key={id || startIndex + index}
                        className="border-b border-gray-100 last:border-none hover:bg-gray-50/80 transition"
                      >
                        <td className="py-4 px-5">
                          <span className="inline-flex px-2.5 py-0.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                            {invoiceNumber}
                          </span>
                        </td>
                        <td className="py-4 px-5 font-bold text-gray-900">
                          {customer.fullname || customer.name || '-'}
                        </td>
                        <td className="py-4 px-5 text-gray-800">
                          {customer.phone || '-'}
                        </td>
                        <td className="py-4 px-5 text-gray-800">
                          {customer.email || '-'}
                        </td>
                        <td className="py-4 px-5 text-gray-800">
                          {customer.address || '-'}
                        </td>
                        <td className="py-4 px-5">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              (customer.status || 'Active') === 'Active'
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-gray-100 text-gray-700 border border-gray-200'
                            }`}
                          >
                            {customer.status || 'Active'}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingCustomer(customer)}
                              title="View Customer Details"
                              className="w-9 h-9 rounded-lg bg-[#0b7a3e] hover:bg-[#096232] text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setUpdatingCustomer(customer)}
                              title="Update Customer"
                              className="w-9 h-9 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                            >
                              <SquarePen className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCustomer(customer)}
                              title="Delete Customer"
                              className="w-9 h-9 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && customers.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-t border-gray-100 bg-[#fafcfb] text-xs text-gray-600">
              <p>
                Show{' '}
                <span className="font-bold text-gray-900">
                  {startIndex + 1}–{Math.min(startIndex + pageSize, customers.length)}
                </span>{' '}
                of{' '}
                <span className="font-bold text-gray-900">
                  {customers.length}
                </span>
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg font-bold transition cursor-pointer ${
                        safePage === pageNum
                          ? 'bg-[#0b7a3e] text-white'
                          : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <CustomerDetails
        isOpen={Boolean(viewingCustomer)}
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        onEdit={(item) => {
          setViewingCustomer(null);
          setUpdatingCustomer(item);
        }}
        onDelete={(item) => {
          setViewingCustomer(null);
          setDeletingCustomer(item);
        }}
      />

      {isAddOpen && (
        <ModalErrorBoundary onClose={() => setIsAddOpen(false)}>
          <AddCustomers
            isOpen={isAddOpen}
            open={isAddOpen}
            onClose={() => setIsAddOpen(false)}
            onSave={handleCreated}
            onCreated={handleCreated}
          />
        </ModalErrorBoundary>
      )}

      <UpdateCustomer
        isOpen={Boolean(updatingCustomer)}
        onClose={() => setUpdatingCustomer(null)}
        customer={updatingCustomer}
        onUpdated={handleUpdated}
      />

      <DeleteCustomer
        isOpen={Boolean(deletingCustomer)}
        onClose={() => setDeletingCustomer(null)}
        customer={deletingCustomer}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
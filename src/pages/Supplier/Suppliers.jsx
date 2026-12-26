import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import AddSupplier from './AddSupplier';
import UpdateSupplier from './UpdateSupplier';
import DeleteSupplier from './DeleteSupplier';
import SupplierDetails from './SupplierDetails';
import {
  Handshake,
  Plus,
  Eye,
  SquarePen,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { getAllSuppliers } from '../../api/suppliersApi';

export default function Suppliers() {
  const [activeTab, setActiveTab] = useState('suppliers');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewingSupplier, setViewingSupplier] = useState(null);
  const [updatingSupplier, setUpdatingSupplier] = useState(null);
  const [deletingSupplier, setDeletingSupplier] = useState(null);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllSuppliers();
      setSuppliers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta Suppliers-ka ee database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  useEffect(() => {
    setCurrentPage(1);
  }, [pageSize]);

  const handleCreated = (savedDoc) => {
    if (!savedDoc) {
      fetchSuppliers();
      return;
    }
    setSuppliers((prev) => [savedDoc, ...prev]);
    setCurrentPage(1);
  };

  const handleUpdated = (updatedDoc) => {
    if (!updatedDoc) {
      fetchSuppliers();
      return;
    }
    const updatedId = updatedDoc._id || updatedDoc.id;
    setSuppliers((prev) =>
      prev.map((item) =>
        (item._id || item.id) === updatedId ? { ...item, ...updatedDoc } : item
      )
    );
  };

  const handleDeleted = (deletedId) => {
    setSuppliers((prev) =>
      prev.filter((item) => (item._id || item.id) !== deletedId)
    );
  };

  const totalPages = Math.max(1, Math.ceil(suppliers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedSuppliers = useMemo(
    () => suppliers.slice(startIndex, startIndex + pageSize),
    [suppliers, startIndex, pageSize]
  );

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-white p-5 md:p-7 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#e6f9ed] border border-[#c6efd5] text-[#16a34a] flex items-center justify-center shrink-0">
              <Handshake className="w-7 h-7" strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#072916] leading-tight">
                Suppliers
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Manage your suppliers from database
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
              onClick={fetchSuppliers}
              disabled={loading}
              className="inline-flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-2 bg-[#0b7a3e] hover:bg-[#096232] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Add Supplier</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Suppliers Table Card */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-800 font-bold bg-[#fafcfb]">
                  <th className="py-3.5 px-5 w-16">#</th>
                  <th className="py-3.5 px-5">Full Name</th>
                  <th className="py-3.5 px-5">Company</th>
                  <th className="py-3.5 px-5">Phone</th>
                  <th className="py-3.5 px-5">Email</th>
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
                      Soo raraya suppliers-ka database-ka...
                    </td>
                  </tr>
                ) : paginatedSuppliers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-gray-500 text-sm"
                    >
                      Weli supplier lama darin database-ka.
                    </td>
                  </tr>
                ) : (
                  paginatedSuppliers.map((supplier, index) => {
                    const id = supplier._id || supplier.id;

                    return (
                      <tr
                        key={id || startIndex + index}
                        className="border-b border-gray-100 last:border-none hover:bg-gray-50/80 transition"
                      >
                        <td className="py-4 px-5 text-gray-700 font-medium">
                          {startIndex + index + 1}
                        </td>
                        <td className="py-4 px-5 font-bold text-gray-900">
                          {supplier.fullname || supplier.name || '-'}
                        </td>
                        <td className="py-4 px-5 text-gray-800">
                          {supplier.companyName || '-'}
                        </td>
                        <td className="py-4 px-5 text-gray-800">
                          {supplier.phone || '-'}
                        </td>
                        <td className="py-4 px-5 text-gray-800">
                          {supplier.email || '-'}
                        </td>
                        <td className="py-4 px-5">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              (supplier.status || 'Active') === 'Active'
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-gray-100 text-gray-700 border border-gray-200'
                            }`}
                          >
                            {supplier.status || 'Active'}
                          </span>
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingSupplier(supplier)}
                              title="View Supplier Details"
                              className="w-9 h-9 rounded-lg bg-[#0b7a3e] hover:bg-[#096232] text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setUpdatingSupplier(supplier)}
                              title="Update Supplier"
                              className="w-9 h-9 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center shadow-sm transition cursor-pointer"
                            >
                              <SquarePen className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingSupplier(supplier)}
                              title="Delete Supplier"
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

          {/* Pagination Footer */}
          {!loading && suppliers.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-t border-gray-100 bg-[#fafcfb] text-xs text-gray-600">
              <p>
                Show{' '}
                <span className="font-bold text-gray-900">
                  {startIndex + 1}–{Math.min(startIndex + pageSize, suppliers.length)}
                </span>{' '}
                of{' '}
                <span className="font-bold text-gray-900">
                  {suppliers.length}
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

      {/* Supplier Details Modal */}
      <SupplierDetails
        isOpen={Boolean(viewingSupplier)}
        supplier={viewingSupplier}
        onClose={() => setViewingSupplier(null)}
        onEdit={(item) => {
          setViewingSupplier(null);
          setUpdatingSupplier(item);
        }}
        onDelete={(item) => {
          setViewingSupplier(null);
          setDeletingSupplier(item);
        }}
      />

      {/* Add Supplier Modal */}
      <AddSupplier
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSave={(savedDoc) => handleCreated(savedDoc)}
      />

      {/* Update Supplier Modal */}
      <UpdateSupplier
        isOpen={Boolean(updatingSupplier)}
        onClose={() => setUpdatingSupplier(null)}
        supplier={updatingSupplier}
        onUpdated={handleUpdated}
      />

      {/* Delete Supplier Modal */}
      <DeleteSupplier
        isOpen={Boolean(deletingSupplier)}
        onClose={() => setDeletingSupplier(null)}
        supplier={deletingSupplier}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
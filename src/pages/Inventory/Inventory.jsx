import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import InventoryCards from './InventoryCards';
import {
  Printer,
  RefreshCw,
} from 'lucide-react';
import { getInventorySources } from '../../api/inventoryApi';

const getCustomerLabel = (item) => {
  if (item.customerName) return item.customerName;
  if (typeof item.customer === 'string' && item.customer.trim()) return item.customer;
  if (item.customerId && typeof item.customerId === 'object') {
    return (
      item.customerId.name ||
      item.customerId.customerName ||
      item.customerId.shopName ||
      'Customer'
    );
  }
  if (typeof item.note === 'string' && item.note.trim()) return item.note;
  return 'Customer';
};

const getSupplierLabel = (item) => {
  if (item.supplierName) return item.supplierName;
  if (typeof item.supplier === 'string' && item.supplier.trim()) return item.supplier;
  if (item.supplierId && typeof item.supplierId === 'object') {
    return (
      item.supplierId.name ||
      item.supplierId.supplierName ||
      item.supplierId.companyName ||
      'Supplier'
    );
  }
  if (typeof item.note === 'string' && item.note.trim()) return item.note;
  return 'Supplier';
};

export default function Inventory() {
  const [activeTab, setActiveTab] = useState('inventory');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'in' | 'out'

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [stockInList, setStockInList] = useState([]);
  const [stockOutList, setStockOutList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchInventoryData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { stockIn, stockOut, error: fetchError } = await getInventorySources();
      setStockInList(stockIn);
      setStockOutList(stockOut);
      if (fetchError) {
        setError(fetchError);
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta Inventory-ga ee database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInventoryData();
  }, [fetchInventoryData]);

  useEffect(() => {
    setCurrentPage(1);
  }, [typeFilter, pageSize]);

  const { rows, totalStock, availableStock, lowStock } = useMemo(() => {
    const inQty = stockInList.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );
    const outQty = stockOutList.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );

    const currentAvailable = Math.max(inQty - outQty, 0);
    const low = currentAvailable <= 50 ? currentAvailable : 0;

    const normalizedIn = stockInList.map((item, index) => {
      const qty = Math.abs(Number(item.quantity) || 0);
      const unitPrice = Number(item.unitPrice) || 0;
      const totalAmt = Number(
        item.totalAmount ?? item.totalCost ?? qty * unitPrice
      );
      return {
        id: `in-${item._id || item.id || index}`,
        date:
          item.createdDate ||
          item.date ||
          (item.createdAt ? String(item.createdAt).slice(0, 10) : '-'),
        quantity: qty,
        unitPrice: unitPrice.toFixed(2),
        total: totalAmt.toFixed(2),
        source: `In: ${getSupplierLabel(item)}`,
        type: 'in',
        sortTime: new Date(item.createdAt || item.date || 0).getTime(),
      };
    });

    const normalizedOut = stockOutList.map((item, index) => {
      const qty = Math.abs(Number(item.quantity) || 0);
      const unitPrice = Number(item.unitPrice) || 0;
      const totalAmt = Number(
        item.totalAmount ?? item.totalCost ?? qty * unitPrice
      );
      return {
        id: `out-${item._id || item.id || index}`,
        date:
          item.createdDate ||
          item.date ||
          (item.createdAt ? String(item.createdAt).slice(0, 10) : '-'),
        quantity: qty,
        unitPrice: unitPrice.toFixed(2),
        total: totalAmt.toFixed(2),
        source: `Out: ${getCustomerLabel(item)}`,
        type: 'out',
        sortTime: new Date(item.createdAt || item.date || 0).getTime(),
      };
    });

    const combinedRows = [...normalizedIn, ...normalizedOut].sort(
      (a, b) => b.sortTime - a.sortTime
    );

    const filteredRows =
      typeFilter === 'all'
        ? combinedRows
        : combinedRows.filter((row) => row.type === typeFilter);

    return {
      rows: filteredRows,
      totalStock: inQty,
      availableStock: currentAvailable,
      lowStock: low,
    };
  }, [stockInList, stockOutList, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedRows = useMemo(
    () => rows.slice(startIndex, startIndex + pageSize),
    [rows, startIndex, pageSize]
  );

  const handlePrint = () => {
    window.print();
  };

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

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-[#072916] leading-tight">
              Current Stock
            </h2>
            <p className="text-xs sm:text-sm text-gray-500">
              Available avocado in stock (Stock In &amp; Stock Out from Database)
            </p>
          </div>

          <div className="flex items-center gap-2.5 print:hidden">
            <button
              type="button"
              onClick={fetchInventoryData}
              disabled={loading}
              className="inline-flex items-center gap-2 border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 bg-[#0b7a3e] hover:bg-[#096232] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Image + 3 KPI Cards */}
        <InventoryCards
          totalStock={totalStock}
          availableStock={availableStock}
          lowStock={lowStock}
          loading={loading}
        />

        {/* Stock Details Table */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-extrabold text-[#072916]">
              Stock Details
            </h3>

            <div className="flex flex-wrap items-center gap-2.5 print:hidden">
              <div className="inline-flex rounded-xl border border-gray-200 p-1 bg-gray-50 self-start">
                {[
                  { key: 'all', label: 'All' },
                  { key: 'in', label: 'Stock In' },
                  { key: 'out', label: 'Stock Out' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTypeFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      typeFilter === tab.key
                        ? 'bg-[#0b7a3e] text-white'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="px-3 py-1.5 text-xs font-bold border border-gray-200 rounded-xl bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0b7a3e]"
              >
                <option value={5}>5 / page</option>
                <option value={8}>8 / page</option>
                <option value={15}>15 / page</option>
                <option value={25}>25 / page</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-800 font-bold">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Unit Price</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Source</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-500">
                      Soo raraya xogta Stock In iyo Stock Out...
                    </td>
                  </tr>
                ) : paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-500">
                      Weli xog Stock In ama Stock Out ah kuma jirto database-ka.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className="border-b border-gray-100 last:border-none hover:bg-gray-50/70"
                    >
                      <td className="py-3.5 px-4 text-gray-700 font-medium">
                        {startIndex + idx + 1}
                      </td>
                      <td className="py-3.5 px-4 text-gray-800">{row.date}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            row.type === 'out'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-green-50 text-green-700 border border-green-200'
                          }`}
                        >
                          {row.type === 'out' ? 'OUT' : 'IN'}
                        </span>
                      </td>
                      <td
                        className={`py-3.5 px-4 font-bold ${
                          row.type === 'out' ? 'text-red-600' : 'text-[#15803d]'
                        }`}
                      >
                        {row.type === 'out'
                          ? row.quantity.toLocaleString()
                          : `+${row.quantity.toLocaleString()}`}
                      </td>
                      <td className="py-3.5 px-4 text-gray-800">
                        ${row.unitPrice}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-gray-900">
                        ${Number(row.total).toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-gray-700">{row.source}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {!loading && rows.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 mt-4 border-t border-gray-100 text-xs text-gray-600 print:hidden">
              <p>
                Show{' '}
                <span className="font-bold text-gray-900">
                  {startIndex + 1}–{Math.min(startIndex + pageSize, rows.length)}
                </span>{' '}
                of{' '}
                <span className="font-bold text-gray-900">{rows.length}</span>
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
    </div>
  );
}
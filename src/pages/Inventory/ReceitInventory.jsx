import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import {
  ArrowLeft,
  Printer,
  Receipt,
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

export default function ReceitInventory() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('inventory');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'in' | 'out'

  const [stockInList, setStockInList] = useState([]);
  const [stockOutList, setStockOutList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReceiptsData = useCallback(async () => {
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
          'Waa la waayay xogta Receipts-ka ee database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReceiptsData();
  }, [fetchReceiptsData]);

  const { receipts, totalStock, totalStockOut, availableStock } = useMemo(() => {
    const inQty = stockInList.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );
    const outQty = stockOutList.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0),
      0
    );

    const normalizedIn = stockInList.map((item, index) => {
      const qty = Math.abs(Number(item.quantity) || 0);
      const unitPrice = Number(item.unitPrice) || 0;
      const totalAmt = Number(
        item.totalAmount ?? item.totalCost ?? qty * unitPrice
      );
      return {
        id: `in-${item._id || item.id || index}`,
        receiptNo: `RCP-IN-${String(index + 1).padStart(3, '0')}`,
        date:
          item.createdDate ||
          item.date ||
          (item.createdAt ? String(item.createdAt).slice(0, 10) : '-'),
        time: item.createdTime || '',
        quantity: qty,
        unitPrice: unitPrice.toFixed(2),
        total: totalAmt.toFixed(2),
        party: getSupplierLabel(item),
        paymentStatus: item.status || 'Completed',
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
        receiptNo: `RCP-OUT-${String(index + 1).padStart(3, '0')}`,
        date:
          item.createdDate ||
          item.date ||
          (item.createdAt ? String(item.createdAt).slice(0, 10) : '-'),
        time: item.createdTime || '',
        quantity: qty,
        unitPrice: unitPrice.toFixed(2),
        total: totalAmt.toFixed(2),
        party: getCustomerLabel(item),
        paymentStatus: item.paymentStatus || 'Pending',
        type: 'out',
        sortTime: new Date(item.createdAt || item.date || 0).getTime(),
      };
    });

    const combined = [...normalizedIn, ...normalizedOut].sort(
      (a, b) => b.sortTime - a.sortTime
    );

    const filtered =
      typeFilter === 'all'
        ? combined
        : combined.filter((row) => row.type === typeFilter);

    return {
      receipts: filtered,
      totalStock: inQty,
      totalStockOut: outQty,
      availableStock: Math.max(inQty - outQty, 0),
    };
  }, [stockInList, stockOutList, typeFilter]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <div className="print:hidden">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-white p-5 md:p-7 overflow-y-auto">
        <div className="print:hidden">
          <Topbar setSidebarOpen={setSidebarOpen} />
        </div>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 cursor-pointer"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-2xl font-extrabold text-[#072916] leading-tight flex items-center gap-2">
                <Receipt className="w-6 h-6 text-[#0b7a3e]" />
                Last Receipts
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Print-ready Stock In &amp; Stock Out receipts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchReceiptsData}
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
              <span>Print Receipts</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden">
            {error}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="mb-5 flex items-center justify-between gap-3 print:hidden">
          <div className="inline-flex rounded-xl border border-gray-200 p-1 bg-gray-50">
            {[
              { key: 'all', label: 'All Receipts' },
              { key: 'in', label: 'Stock In' },
              { key: 'out', label: 'Stock Out' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  typeFilter === tab.key
                    ? 'bg-[#0b7a3e] text-white'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Printable Receipt Sheet */}
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 print:border-none print:shadow-none print:p-0 print:max-w-none">
          <div className="text-center border-b border-dashed border-gray-300 pb-5 mb-5">
            <h1 className="text-xl font-extrabold text-[#072916]">
              FreshStock — Last Receipts
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Mogadishu, Somalia • {new Date().toLocaleDateString('en-CA')}
            </p>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-3 text-center bg-[#f4f7f5] rounded-xl p-4 border border-gray-200/80 mb-6">
            <div>
              <p className="text-xs text-gray-500 font-semibold">Stock In</p>
              <p className="text-lg font-extrabold text-[#15803d]">
                {loading ? '...' : totalStock.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold">Stock Out</p>
              <p className="text-lg font-extrabold text-red-600">
                {loading ? '...' : totalStockOut.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-semibold">Current Stock</p>
              <p className="text-lg font-extrabold text-[#072916]">
                {loading ? '...' : availableStock.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Receipts List */}
          {loading ? (
            <p className="text-center text-gray-500 py-10 text-sm">
              Soo raraya receipts-ka...
            </p>
          ) : receipts.length === 0 ? (
            <p className="text-center text-gray-500 py-10 text-sm">
              Wax receipt ah lama helin.
            </p>
          ) : (
            <div className="space-y-3">
              {receipts.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-xl border border-gray-200/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-gray-900">
                        {rec.party}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          rec.type === 'out'
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-green-50 text-green-700 border border-green-200'
                        }`}
                      >
                        {rec.type === 'out' ? 'OUT' : 'IN'}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                        {rec.paymentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {rec.receiptNo} • {rec.date}
                      {rec.time ? ` ${rec.time}` : ''}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-base font-extrabold text-gray-900">
                      ${Number(rec.total).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {rec.quantity.toLocaleString()} xabo @ ${rec.unitPrice}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-dashed border-gray-300 mt-6 pt-4 flex items-center justify-between text-xs text-gray-500">
            <span>Mahadsanid isticmaalka FreshStock</span>
            <span className="font-semibold text-gray-700">
              Total Receipts: {receipts.length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
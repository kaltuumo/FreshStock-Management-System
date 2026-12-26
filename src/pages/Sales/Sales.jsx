import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  Eye,
  Printer,
  SquarePen,
  Trash2,
  Download,
  X,
  Search,
  ChevronDown,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import { salesApi } from "../../api/salesApi";
import SalesCard from "./SalesCard";
import AddSales from "./AddSales";
import UpdateSale from "./UpdateSale";
import DeleteSale from "./DeleteSale";
import SaleDetails from "./SaleDetails";

const csvEscape = (value) => {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
};

export default function Sales({ activeTab = "sales", setActiveTab }) {
  const [sales, setSales] = useState([]);
  const [stats, setStats] = useState({
    totalSales: 0,
    todaySales: 0,
    invoicesCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [methodFilter, setMethodFilter] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);
  const [updatingSale, setUpdatingSale] = useState(null);
  const [deletingSale, setDeletingSale] = useState(null);
  const [printSale, setPrintSale] = useState(null);
  const [printMode, setPrintMode] = useState("invoice"); // "invoice" | "all"

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);

  const fetchSales = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg("");

      const res = await salesApi.getAllSales({
        search: searchTerm,
        method: methodFilter,
      });

      if (res?.success) {
        setSales(Array.isArray(res.data) ? res.data : []);
        setStats(
          res.stats || {
            totalSales: 0,
            todaySales: 0,
            invoicesCount: 0,
          }
        );
      } else {
        setErrorMsg(res?.message || "Failed to load sales");
      }
    } catch (err) {
      console.error("FETCH SALES ERROR:", err);
      setErrorMsg(
        err.response?.data?.message ||
          err.message ||
          "Network error while fetching sales"
      );
    } finally {
      setLoading(false);
    }
  }, [searchTerm, methodFilter]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, methodFilter, pageSize]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const totalPages = Math.max(1, Math.ceil(sales.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedSales = sales.slice(startIndex, startIndex + pageSize);

  const downloadCsv = (rows, filename) => {
    const csvContent = rows
      .map((row) => row.map(csvEscape).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadInvoice = (sale) => {
    const amountNum = Number(sale.amount || 0);
    const dateStr = sale.date || sale.createdDate || "-";
    const timeStr = sale.createdTime || "-";

    const rows = [
      ["FRESHSTOCK - AVOCADO SALES INVOICE"],
      [""],
      [
        "Invoice",
        "Customer",
        "Date",
        "Time",
        "Method",
        "Status",
        "Items",
        "Note",
        "Amount ($)",
      ],
      [
        sale.invoice,
        sale.customer,
        dateStr,
        timeStr,
        sale.method,
        sale.status || "Paid",
        sale.items,
        sale.note || "-",
        amountNum.toFixed(2),
      ],
      [""],
      ["", "", "", "", "", "", "", "TOTAL", amountNum.toFixed(2)],
    ];

    downloadCsv(rows, `${sale.invoice || "Invoice"}.csv`);
  };

  const handleExportAllExcel = () => {
    if (!sales.length) return;

    const totalAmount = sales.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );

    const rows = [
      ["FRESHSTOCK - ALL SALES REPORT"],
      [""],
      [
        "#",
        "Invoice",
        "Customer",
        "Items",
        "Method",
        "Status",
        "Date",
        "Time",
        "Note",
        "Amount ($)",
      ],
      ...sales.map((sale, index) => [
        index + 1,
        sale.invoice || "-",
        sale.customer || "-",
        sale.items || "-",
        sale.method || "-",
        sale.status || "Paid",
        sale.date || sale.createdDate || "-",
        sale.createdTime || "-",
        sale.note || "-",
        Number(sale.amount || 0).toFixed(2),
      ]),
      [""],
      ["", "", "", "", "", "", "", "", "TOTAL", totalAmount.toFixed(2)],
    ];

    downloadCsv(rows, "sales-report.csv");
    setExportMenuOpen(false);
  };

  const handleExportAllPdf = () => {
    if (!sales.length) return;
    setExportMenuOpen(false);
    setPrintSale(null);
    setPrintMode("all");
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handlePrintInvoice = (sale) => {
    setPrintMode("invoice");
    setPrintSale(sale);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const activePrintSale = printSale || selectedSale;
  const totalSalesAmount = sales.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  return (
    <div className="flex min-h-screen bg-[#f4f7f5] text-slate-900">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          #printable-invoice,
          #printable-all-sales {
            display: block !important;
            position: static !important;
            width: 100%;
            padding: 24px;
            background: #ffffff;
          }
        }
      `}</style>

      <div className="no-print">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      <main className="flex-1 p-6 md:p-8 overflow-x-auto no-print">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950">
              Sales
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Create new sales, print, and export Excel or PDF invoices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                disabled={!sales.length}
                onClick={() => setExportMenuOpen((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 border border-slate-200 font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export All</span>
                <ChevronDown className="w-4 h-4 text-slate-500" />
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-30">
                  <button
                    type="button"
                    onClick={handleExportAllExcel}
                    className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#16a34a] shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900">
                        All Sales (Excel / CSV)
                      </p>
                      <p className="text-xs text-slate-500">
                        {sales.length} invoices
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportAllPdf}
                    className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer border-t border-slate-100"
                  >
                    <FileText className="w-4 h-4 text-[#2563eb] shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-900">
                        All Sales (PDF)
                      </p>
                      <p className="text-xs text-slate-500">
                        Save as PDF via Print
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setErrorMsg("");
                setIsAddOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>New Sale</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg("")}
              className="text-red-500 hover:text-red-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <SalesCard stats={stats} salesCount={sales.length} />

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Sales</h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search invoice or customer..."
                  className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">All Methods</option>
                <option value="Cash">Cash</option>
                <option value="Mobile">Mobile</option>
                <option value="Card">Card</option>
              </select>

              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value={5}>5 / page</option>
                <option value={8}>8 / page</option>
                <option value={15}>15 / page</option>
                <option value={25}>25 / page</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[650px]">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-700">
                  <th className="py-3 px-3 w-12">#</th>
                  <th className="py-3 px-3">Invoice</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      Loading sales...
                    </td>
                  </tr>
                ) : paginatedSales.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      No sales found.
                    </td>
                  </tr>
                ) : (
                  paginatedSales.map((sale, index) => (
                    <tr
                      key={sale._id || sale.id || sale.invoice}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-3 text-slate-600 font-medium">
                        {startIndex + index + 1}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-slate-900">
                        {sale.invoice}
                      </td>
                      <td className="py-3.5 px-3 text-slate-800 font-medium">
                        {sale.customer}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-slate-900">
                        ${Number(sale.amount || 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 font-medium">
                        {sale.method}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500">
                        {sale.date || sale.createdDate || "-"}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            title="View Invoice"
                            onClick={() => setSelectedSale(sale)}
                            className="w-7 h-7 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" strokeWidth={2.3} />
                          </button>
                          <button
                            type="button"
                            title="Print Invoice"
                            onClick={() => handlePrintInvoice(sale)}
                            className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-950 text-white flex items-center justify-center transition cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" strokeWidth={2.3} />
                          </button>
                          <button
                            type="button"
                            title="Update Sale"
                            onClick={() => setUpdatingSale(sale)}
                            className="w-7 h-7 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white shadow-sm ring-2 ring-emerald-500/20 flex items-center justify-center transition cursor-pointer"
                          >
                            <SquarePen className="w-3.5 h-3.5" strokeWidth={2.3} />
                          </button>
                          <button
                            type="button"
                            title="Delete Sale"
                            onClick={() => setDeletingSale(sale)}
                            className="w-7 h-7 rounded-full bg-[#dc2626] hover:bg-[#b91c1c] text-white flex items-center justify-center transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={2.3} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {!loading && sales.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 mt-4 border-t border-slate-100 text-xs text-slate-600">
              <p>
                Show{" "}
                <span className="font-bold text-slate-900">
                  {startIndex + 1}–{Math.min(startIndex + pageSize, sales.length)}
                </span>{" "}
                of{" "}
                <span className="font-bold text-slate-900">
                  {sales.length}
                </span>
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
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
                          ? "bg-[#16a34a] text-white"
                          : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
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
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <AddSales
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCreated={fetchSales}
      />

      <UpdateSale
        isOpen={Boolean(updatingSale)}
        sale={updatingSale}
        onClose={() => setUpdatingSale(null)}
        onUpdated={fetchSales}
      />

      <DeleteSale
        isOpen={Boolean(deletingSale)}
        sale={deletingSale}
        onClose={() => setDeletingSale(null)}
        onDeleted={fetchSales}
      />

      <SaleDetails
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
        onDownload={handleDownloadInvoice}
        onPrint={handlePrintInvoice}
      />

      {/* Single Invoice Printable View */}
      {printMode === "invoice" && activePrintSale && (
        <div
          id="printable-invoice"
          className="hidden print:block bg-white text-slate-900"
        >
          <div className="flex items-start justify-between border-b border-slate-300 pb-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                FreshStock
              </h2>
              <p className="text-sm text-slate-500">
                Avocado Sales &amp; Stock Invoice
              </p>
            </div>
            <div className="text-right text-sm">
              <p className="font-bold text-base">{activePrintSale.invoice}</p>
              <p className="text-slate-600">
                Date: {activePrintSale.date || activePrintSale.createdDate || "-"}
              </p>
              {activePrintSale.createdTime && (
                <p className="text-slate-600">
                  Time: {activePrintSale.createdTime}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-between text-sm mb-6">
            <div>
              <p className="text-slate-500 text-xs uppercase font-semibold">
                Bill To
              </p>
              <p className="font-bold text-base mt-0.5">
                {activePrintSale.customer}
              </p>
            </div>
            <div className="text-right">
              <p className="text-slate-500 text-xs uppercase font-semibold">
                Payment
              </p>
              <p className="font-semibold mt-0.5">
                {activePrintSale.method} • {activePrintSale.status || "Paid"}
              </p>
            </div>
          </div>

          <table className="w-full border-collapse border border-slate-300 text-sm mb-6">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-3 py-2 text-left">
                  Items / Description
                </th>
                <th className="border border-slate-300 px-3 py-2 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-slate-300 px-3 py-3">
                  {activePrintSale.items}
                  {activePrintSale.note && (
                    <div className="text-xs text-slate-500 mt-1">
                      Note: {activePrintSale.note}
                    </div>
                  )}
                </td>
                <td className="border border-slate-300 px-3 py-3 text-right font-bold">
                  ${Number(activePrintSale.amount || 0).toFixed(2)}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="flex justify-end text-lg font-extrabold">
            Total: ${Number(activePrintSale.amount || 0).toFixed(2)}
          </div>
        </div>
      )}

      {/* All Sales Printable / PDF View */}
      {printMode === "all" && (
        <div
          id="printable-all-sales"
          className="hidden print:block bg-white text-slate-900"
        >
          <div className="flex items-start justify-between border-b border-slate-300 pb-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">
                FreshStock
              </h2>
              <p className="text-sm text-slate-500">All Sales Report</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-bold">Invoices: {sales.length}</p>
              <p className="text-slate-600">
                Total: ${totalSalesAmount.toFixed(2)}
              </p>
            </div>
          </div>

          <table className="w-full border-collapse border border-slate-300 text-sm mb-6">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-3 py-2 text-left">#</th>
                <th className="border border-slate-300 px-3 py-2 text-left">
                  Invoice
                </th>
                <th className="border border-slate-300 px-3 py-2 text-left">
                  Customer
                </th>
                <th className="border border-slate-300 px-3 py-2 text-left">
                  Method
                </th>
                <th className="border border-slate-300 px-3 py-2 text-left">
                  Date
                </th>
                <th className="border border-slate-300 px-3 py-2 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {sales.map((sale, index) => (
                <tr key={sale._id || sale.id || sale.invoice || index}>
                  <td className="border border-slate-300 px-3 py-2">
                    {index + 1}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 font-semibold">
                    {sale.invoice}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {sale.customer}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {sale.method}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">
                    {sale.date || sale.createdDate || "-"}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-bold">
                    ${Number(sale.amount || 0).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end text-lg font-extrabold">
            Total Sales: ${totalSalesAmount.toFixed(2)}
          </div>
        </div>
      )}
    </div>
  );
}
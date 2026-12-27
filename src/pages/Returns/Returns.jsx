import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  X,
  Search,
  Eye,
  Pencil,
  Trash2,
  Download,
  ChevronDown,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import { returnsApi } from "../../api/returnsApi";
import ReturnsCard from "./ReturnsCard";
import AddReturn from "./AddReturn";
import ReturnDetails from "./ReturnDetails";
import UpdateReturn from "./UpdateReturn";
import DeleteReturn from "./DeleteReturn";

const csvEscape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function Returns() {
  const [sidebarTab, setSidebarTab] = useState("returns");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [returnsList, setReturnsList] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    customer: 0,
    supplier: 0,
    approved: 0,
    pending: 0,
  });

  const [activeTab, setActiveTab] = useState("customer"); // "customer" | "supplier"
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef(null);

  const fetchReturns = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg("");

      const res = await returnsApi.getAllReturns({
        search: searchTerm,
        status: statusFilter,
      });

      if (res?.success) {
        setReturnsList(Array.isArray(res.data) ? res.data : []);
        if (res.stats) {
          setStats(res.stats);
        }
      } else {
        setErrorMsg(res?.message || "Failed to load returns");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          err.message ||
          "Network error while fetching returns"
      );
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, statusFilter, pageSize]);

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

  const filteredReturns = useMemo(() => {
    const targetType = activeTab === "customer" ? "Customer" : "Supplier";
    return returnsList.filter((item) => {
      const matchesType = item.type === targetType;
      const matchesStatus = !statusFilter || item.status === statusFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        String(item.returnNo || "").toLowerCase().includes(q) ||
        String(item.product || "").toLowerCase().includes(q) ||
        String(item.reason || "").toLowerCase().includes(q) ||
        String(item.note || "").toLowerCase().includes(q);
      return matchesType && matchesStatus && matchesSearch;
    });
  }, [returnsList, activeTab, statusFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredReturns.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedReturns = useMemo(
    () => filteredReturns.slice(startIndex, startIndex + pageSize),
    [filteredReturns, startIndex, pageSize]
  );

  const downloadCsv = (rows, filename) => {
    const csvContent = rows
      .map((row) => row.map(csvEscape).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAllExcel = () => {
    if (!filteredReturns.length) return;
    const label =
      activeTab === "customer" ? "customer-returns" : "supplier-returns";
    const rows = [
      [`FRESHSTOCK - ${label.toUpperCase()} REPORT`],
      [""],
      [
        "#",
        "Return No.",
        "Type",
        "Product",
        "Qty",
        "Date",
        "Status",
        "Reason",
        "Note",
      ],
      ...filteredReturns.map((item, idx) => [
        idx + 1,
        item.returnNo || "-",
        item.type || "-",
        item.product || "-",
        item.qty ?? 0,
        item.date || item.createdDate || "-",
        item.status || "Pending",
        item.reason || "-",
        item.note || "-",
      ]),
    ];
    downloadCsv(rows, `${label}.csv`);
    setExportMenuOpen(false);
  };

  const handleExportAllPdf = () => {
    if (!filteredReturns.length) return;
    setExportMenuOpen(false);
    setTimeout(() => window.print(), 150);
  };

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <style>{`
        @media print {
          .no-print { display: none !important; }
          #printable-returns-all {
            display: block !important;
            position: static !important;
            width: 100%;
            padding: 24px;
            background: #ffffff;
          }
        }
      `}</style>

      <div className="no-print">
        <Sidebar
          activeTab={sidebarTab}
          setActiveTab={setSidebarTab}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-[#f8faf9] p-5 md:p-8 overflow-y-auto text-slate-900 no-print">
        <Topbar setSidebarOpen={setSidebarOpen} />

        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
                Returns
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Manage returned items from customers or to suppliers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="relative" ref={exportMenuRef}>
                <button
                  type="button"
                  disabled={!filteredReturns.length}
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
                          Excel / CSV
                        </p>
                        <p className="text-xs text-slate-500">
                          {filteredReturns.length} records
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
                          PDF Report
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
                <span>New Return</span>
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

          <ReturnsCard stats={stats} returnsCount={returnsList.length} />

          {/* Sub Tabs + Filters */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab("customer")}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                  activeTab === "customer"
                    ? "bg-[#16a34a] text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                Customer Returns
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("supplier")}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                  activeTab === "supplier"
                    ? "bg-[#16a34a] text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                Supplier Returns
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search return no, product, reason, note..."
                  className="pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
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

          {/* Table Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-800 font-bold">
                    <th className="py-4 px-5 w-14">#</th>
                    <th className="py-4 px-5">Return No.</th>
                    <th className="py-4 px-5">Type</th>
                    <th className="py-4 px-5">Product</th>
                    <th className="py-4 px-5">Qty</th>
                    <th className="py-4 px-5">Date</th>
                    <th className="py-4 px-5">Status</th>
                    <th className="py-4 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500 text-sm"
                      >
                        Loading returns...
                      </td>
                    </tr>
                  ) : paginatedReturns.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-500 text-sm"
                      >
                        No returns found for this tab.
                      </td>
                    </tr>
                  ) : (
                    paginatedReturns.map((item, idx) => {
                      const itemId = item._id || item.id;
                      return (
                        <tr
                          key={itemId}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-4 px-5 font-medium text-slate-600">
                            {startIndex + idx + 1}
                          </td>
                          <td className="py-4 px-5 font-bold text-slate-900">
                            {item.returnNo}
                          </td>
                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                                item.type === "Customer"
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {item.type}
                            </span>
                          </td>
                          <td className="py-4 px-5 font-medium text-slate-800">
                            <div>{item.product}</div>
                            {item.reason && (
                              <div className="text-xs text-slate-500">
                                Reason: {item.reason}
                              </div>
                            )}
                            {item.note && (
                              <div className="text-xs text-slate-400">
                                Note: {item.note}
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-5 font-semibold text-slate-900">
                            {item.qty}
                          </td>
                          <td className="py-4 px-5 text-slate-600">
                            {item.date || item.createdDate || "-"}
                          </td>
                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold ${
                                item.status === "Approved"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-4 px-5">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                title="View Return"
                                onClick={() => setSelectedItem(item)}
                                className="w-7 h-7 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center transition cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" strokeWidth={2.3} />
                              </button>
                              <button
                                type="button"
                                title="Update Return"
                                onClick={() => setEditItem(item)}
                                className="w-7 h-7 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-center transition cursor-pointer"
                              >
                                <Pencil
                                  className="w-3.5 h-3.5"
                                  strokeWidth={2.3}
                                />
                              </button>
                              <button
                                type="button"
                                title="Delete Return"
                                onClick={() => setDeleteItem(item)}
                                className="w-7 h-7 rounded-full bg-[#ef4444] hover:bg-[#dc2626] text-white flex items-center justify-center transition cursor-pointer"
                              >
                                <Trash2
                                  className="w-3.5 h-3.5"
                                  strokeWidth={2.3}
                                />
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
            {!loading && filteredReturns.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600">
                <p>
                  Show{" "}
                  <span className="font-bold text-slate-900">
                    {startIndex + 1}–
                    {Math.min(startIndex + pageSize, filteredReturns.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-slate-900">
                    {filteredReturns.length}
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
        </div>
      </div>

      <AddReturn
        isOpen={isAddOpen}
        defaultType={activeTab === "supplier" ? "Supplier" : "Customer"}
        onClose={() => setIsAddOpen(false)}
        onCreated={(createdType) => {
          setActiveTab(createdType === "Supplier" ? "supplier" : "customer");
          fetchReturns();
        }}
      />

      <ReturnDetails
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onEdit={(item) => {
          setSelectedItem(null);
          setEditItem(item);
        }}
        onDelete={(item) => {
          setSelectedItem(null);
          setDeleteItem(item);
        }}
      />

      <UpdateReturn
        item={editItem}
        onClose={() => setEditItem(null)}
        onUpdated={fetchReturns}
      />

      <DeleteReturn
        item={deleteItem}
        onClose={() => setDeleteItem(null)}
        onDeleted={fetchReturns}
      />

      {/* Printable All Returns */}
      <div
        id="printable-returns-all"
        className="hidden print:block bg-white text-slate-900"
      >
        <div className="flex items-start justify-between border-b border-slate-300 pb-4 mb-5">
          <div>
            <h2 className="text-2xl font-extrabold">FreshStock</h2>
            <p className="text-sm text-slate-500">
              {activeTab === "customer"
                ? "Customer Returns Report"
                : "Supplier Returns Report"}
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="font-bold">Records: {filteredReturns.length}</p>
          </div>
        </div>
        <table className="w-full border-collapse border border-slate-300 text-sm">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-3 py-2 text-left">#</th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Return No.
              </th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Type
              </th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Product
              </th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Qty
              </th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Date
              </th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Status
              </th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Reason
              </th>
              <th className="border border-slate-300 px-3 py-2 text-left">
                Note
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredReturns.map((item, idx) => (
              <tr key={item._id || item.id || idx}>
                <td className="border border-slate-300 px-3 py-2">{idx + 1}</td>
                <td className="border border-slate-300 px-3 py-2 font-semibold">
                  {item.returnNo}
                </td>
                <td className="border border-slate-300 px-3 py-2">{item.type}</td>
                <td className="border border-slate-300 px-3 py-2">
                  {item.product}
                </td>
                <td className="border border-slate-300 px-3 py-2 font-bold">
                  {item.qty}
                </td>
                <td className="border border-slate-300 px-3 py-2">
                  {item.date || item.createdDate || "-"}
                </td>
                <td className="border border-slate-300 px-3 py-2">
                  {item.status}
                </td>
                <td className="border border-slate-300 px-3 py-2">
                  {item.reason || "-"}
                </td>
                <td className="border border-slate-300 px-3 py-2">
                  {item.note || "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Plus,
  Eye,
  Pencil,
  Trash2,
  X,
  Search,
  Download,
  Printer,
  ChevronDown,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import { stockAdjustmentsApi } from "../../api/stockAdjustmentsApi";
import AdjustmentCard from "./AdjustmentCard";
import AddAdjustment from "./AddAdjustment";
import AdjustmentDetails from "./AdjustmentDetails";
import UpdateAdjustment from "./UpdateAdjustment";
import DeleteAdjustment from "./DeleteAdjustment";

const csvEscape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function StockAdjustments() {
  const [sidebarTab, setSidebarTab] = useState("stock-adjustments");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [adjustments, setAdjustments] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    increased: 0,
    decreased: 0,
  });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [printItem, setPrintItem] = useState(null);

  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const downloadMenuRef = useRef(null);

  const fetchAdjustments = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg("");

      const res = await stockAdjustmentsApi.getAllAdjustments({
        search: searchTerm,
        type: typeFilter,
      });

      if (res?.success) {
        setAdjustments(Array.isArray(res.data) ? res.data : []);
        setStats(
          res.stats || {
            total: 0,
            increased: 0,
            decreased: 0,
          }
        );
      } else {
        setErrorMsg(res?.message || "Failed to load adjustments");
      }
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          err.message ||
          "Network error while fetching adjustments"
      );
    } finally {
      setLoading(false);
    }
  }, [searchTerm, typeFilter]);

  useEffect(() => {
    fetchAdjustments();
  }, [fetchAdjustments]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, pageSize]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(event.target)
      ) {
        setDownloadMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const totalPages = Math.max(1, Math.ceil(adjustments.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedAdjustments = adjustments.slice(
    startIndex,
    startIndex + pageSize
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

  const handleDownloadSingle = (item) => {
    if (!item) return;

    const qtyNum = Number(item.qty ?? 0);
    const typeLabel = item.type || (qtyNum >= 0 ? "Increase" : "Decrease");
    const formattedQty = qtyNum > 0 ? `+${qtyNum}` : String(qtyNum);

    const rows = [
      ["FRESHSTOCK - SINGLE STOCK ADJUSTMENT"],
      [""],
      ["ID", "Product", "Type", "Qty", "Reason", "Date", "Time", "Note"],
      [
        item._id || item.id || "-",
        item.product || "-",
        typeLabel,
        formattedQty,
        item.reason || "-",
        item.date || item.createdDate || "-",
        item.createdTime || "-",
        item.note || "-",
      ],
    ];

    const safeName = String(item.product || "adjustment")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");

    downloadCsv(rows, `adjustment-${safeName}.csv`);
    setDownloadMenuOpen(false);
  };

  const handleDownloadAllPage = () => {
    if (!paginatedAdjustments.length) return;

    const rows = [
      [`FRESHSTOCK - STOCK ADJUSTMENTS (PAGE ${safePage})`],
      [""],
      ["#", "ID", "Product", "Type", "Qty", "Reason", "Date", "Note"],
      ...paginatedAdjustments.map((item, idx) => {
        const qtyNum = Number(item.qty ?? 0);
        const typeLabel = item.type || (qtyNum >= 0 ? "Increase" : "Decrease");
        const formattedQty = qtyNum > 0 ? `+${qtyNum}` : String(qtyNum);
        return [
          startIndex + idx + 1,
          item._id || item.id || "-",
          item.product || "-",
          typeLabel,
          formattedQty,
          item.reason || "-",
          item.date || item.createdDate || "-",
          item.note || "-",
        ];
      }),
    ];

    downloadCsv(rows, `stock-adjustments-page-${safePage}.csv`);
    setDownloadMenuOpen(false);
  };

  const handlePrintAdjustment = (item) => {
    setPrintItem(item);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const handlePrintReport = () => {
    setPrintItem(null);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  const firstAdjustment = paginatedAdjustments[0] || adjustments[0] || null;

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }
          #printable-adjustments-report {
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
                Stock Adjustments
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Adjust stock quantity (damage, loss, or correction).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handlePrintReport}
                className="inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-950 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>

              {/* Download Dropdown: Single vs All Page */}
              <div className="relative" ref={downloadMenuRef}>
                <button
                  type="button"
                  disabled={!adjustments.length}
                  onClick={() => setDownloadMenuOpen((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 border border-slate-200 font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                </button>

                {downloadMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-slate-200 shadow-lg py-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedItem || firstAdjustment;
                        handleDownloadSingle(target);
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 flex items-start gap-2.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#16a34a] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900">
                          Download Single
                        </p>
                        <p className="text-xs text-slate-500 truncate max-w-[175px]">
                          {(selectedItem || firstAdjustment)?.product ||
                            "Selected item"}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadAllPage}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50 flex items-start gap-2.5 cursor-pointer border-t border-slate-100"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-[#2563eb] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900">
                          Download Current Page
                        </p>
                        <p className="text-xs text-slate-500">
                          {paginatedAdjustments.length} records (.csv)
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
                className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                <span>New Adjustment</span>
              </button>
            </div>
          </div>

          {/* Error Alert */}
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

          {/* 3 KPI Cards */}
          <AdjustmentCard stats={stats} adjustmentsCount={adjustments.length} />

          {/* Adjustment History Table Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 md:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h2 className="text-lg font-extrabold text-slate-900">
                Adjustment History
              </h2>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search product or reason..."
                    className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">All Types</option>
                  <option value="Increase">Increase</option>
                  <option value="Decrease">Decrease</option>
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
              <table className="w-full text-left border-collapse min-w-[650px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-700 font-bold">
                    <th className="py-3 px-3 w-12">#</th>
                    <th className="py-3 px-3">Product</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Qty</th>
                    <th className="py-3 px-3">Reason</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-9 text-center text-slate-500 text-sm"
                      >
                        Loading adjustments...
                      </td>
                    </tr>
                  ) : paginatedAdjustments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-9 text-center text-slate-500 text-sm"
                      >
                        No adjustments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    paginatedAdjustments.map((item, idx) => {
                      const itemId = item._id || item.id;
                      const isIncrease = item.type === "Increase";
                      return (
                        <tr
                          key={itemId}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-3.5 px-3 font-medium text-slate-600">
                            {startIndex + idx + 1}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-slate-900">
                            {item.product}
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                isIncrease
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {item.type}
                            </span>
                          </td>
                          <td
                            className={`py-3.5 px-3 font-extrabold ${
                              isIncrease ? "text-[#16a34a]" : "text-[#ef4444]"
                            }`}
                          >
                            {item.qty > 0 ? `+${item.qty}` : item.qty}
                          </td>
                          <td className="py-3.5 px-3 font-medium text-slate-700">
                            {item.reason}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500">
                            {item.date || item.createdDate || "-"}
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                title="View Adjustment"
                                onClick={() => setSelectedItem(item)}
                                className="w-7 h-7 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white flex items-center justify-center transition cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" strokeWidth={2.3} />
                              </button>
                              <button
                                type="button"
                                title="Update Adjustment"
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
                                title="Delete Adjustment"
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
            {!loading && adjustments.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 mt-4 border-t border-slate-100 text-xs text-slate-600">
                <p>
                  Showing{" "}
                  <span className="font-bold text-slate-900">
                    {startIndex + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-bold text-slate-900">
                    {Math.min(startIndex + pageSize, adjustments.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-slate-900">
                    {adjustments.length}
                  </span>{" "}
                  records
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

      <AddAdjustment
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onCreated={fetchAdjustments}
      />

      <AdjustmentDetails
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onDownload={handleDownloadSingle}
        onPrint={handlePrintAdjustment}
        onEdit={(item) => {
          setSelectedItem(null);
          setEditItem(item);
        }}
        onDelete={(item) => {
          setSelectedItem(null);
          setDeleteItem(item);
        }}
      />

      <UpdateAdjustment
        item={editItem}
        onClose={() => setEditItem(null)}
        onUpdated={fetchAdjustments}
      />

      <DeleteAdjustment
        item={deleteItem}
        onClose={() => setDeleteItem(null)}
        onDeleted={(deletedId) => {
          if (printItem?._id === deletedId || printItem?.id === deletedId) {
            setPrintItem(null);
          }
          fetchAdjustments();
        }}
      />

      {/* Printable View */}
      <div
        id="printable-adjustments-report"
        className="hidden print:block bg-white text-slate-900"
      >
        {printItem ? (
          <div className="max-w-lg mx-auto border border-slate-300 rounded-xl p-6">
            <div className="flex items-start justify-between border-b border-slate-300 pb-4 mb-5">
              <div>
                <h2 className="text-2xl font-extrabold">FreshStock</h2>
                <p className="text-sm text-slate-500">
                  Stock Adjustment Receipt
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="font-bold">
                  {printItem.date || printItem.createdDate || "-"}
                </p>
                {printItem.createdTime && (
                  <p className="text-slate-600">{printItem.createdTime}</p>
                )}
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Product:</span>
                <span className="font-bold">{printItem.product}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Type:</span>
                <span className="font-semibold">{printItem.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Qty:</span>
                <span className="font-extrabold">
                  {printItem.qty > 0 ? `+${printItem.qty}` : printItem.qty}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Reason:</span>
                <span>{printItem.reason || "-"}</span>
              </div>
              {printItem.note && (
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Note:</span>
                  <span className="text-right">{printItem.note}</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-start justify-between border-b border-slate-300 pb-4 mb-5">
              <div>
                <h2 className="text-2xl font-extrabold">FreshStock</h2>
                <p className="text-sm text-slate-500">
                  Stock Adjustments Report
                </p>
              </div>
              <div className="text-right text-sm">
                <p>Total: {stats.total ?? adjustments.length}</p>
                <p>Increased: {stats.increased ?? 0}</p>
                <p>Decreased: {stats.decreased ?? 0}</p>
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300 text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-2 text-left">#</th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Product
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Type
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Qty
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Reason
                  </th>
                  <th className="border border-slate-300 px-3 py-2 text-left">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                {adjustments.map((item, idx) => (
                  <tr key={item._id || item.id || idx}>
                    <td className="border border-slate-300 px-3 py-2">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-semibold">
                      {item.product}
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      {item.type}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 font-bold">
                      {item.qty > 0 ? `+${item.qty}` : item.qty}
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      {item.reason || "-"}
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      {item.date || item.createdDate || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
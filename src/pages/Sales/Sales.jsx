import React, { useMemo, useState } from "react";
import {
  Plus,
  PackagePlus,
  Package,
  Box,
  Eye,
  Download,
  X,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";// haddii path-kaagu ka duwan yahay wax ka beddel

const initialSales = [
  {
    id: 1,
    invoice: "INV-001",
    customer: "Ahmed Ali",
    amount: 50.0,
    method: "Cash",
    date: "Dec 22, 2026",
    items: "10x Avocado Crate",
  },
  {
    id: 2,
    invoice: "INV-002",
    customer: "Fatima Hassan",
    amount: 30.0,
    method: "Mobile",
    date: "Dec 23, 2026",
    items: "6x Avocado Crate",
  },
  {
    id: 3,
    invoice: "INV-003",
    customer: "Omar Mohamed",
    amount: 40.0,
    method: "Cash",
    date: "Dec 25, 2026",
    items: "8x Avocado Crate",
  },
];

export default function Sales({ activeTab = "sales", setActiveTab }) {
  const [sales, setSales] = useState(initialSales);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);

  const [formData, setFormData] = useState({
    customer: "",
    amount: "",
    method: "Cash",
    items: "Avocado Stock",
  });

  // Qiimeynta guud (waxaad u beddeli kartaa xogtaada API/backend)
  const stats = useMemo(() => {
    const extraTotal = sales
      .filter((s) => !initialSales.some((init) => init.id === s.id))
      .reduce((sum, s) => sum + Number(s.amount || 0), 0);

    const todayExtra = sales
      .filter((s) => s.date.includes("Dec 25") && !initialSales.some((init) => init.id === s.id))
      .reduce((sum, s) => sum + Number(s.amount || 0), 0);

    return {
      totalSales: 1250 + extraTotal,
      todaySales: 120 + todayExtra,
      invoicesCount: 25 + (sales.length - initialSales.length),
    };
  }, [sales]);

  const handleCreateSale = (e) => {
    e.preventDefault();
    if (!formData.customer.trim() || !formData.amount) return;

    const nextNum = String(sales.length + 1).padStart(3, "0");
    const newSale = {
      id: Date.now(),
      invoice: `INV-${nextNum}`,
      customer: formData.customer.trim(),
      amount: parseFloat(formData.amount),
      method: formData.method,
      date: "Dec 25, 2026",
      items: formData.items.trim() || "Avocado Stock",
    };

    setSales((prev) => [newSale, ...prev]);
    setFormData({ customer: "", amount: "", method: "Cash", items: "Avocado Stock" });
    setIsModalOpen(false);
  };

  const handleDownloadInvoice = (sale) => {
    const content = [
      `AVOCADO STOCK - INVOICE`,
      `Invoice: ${sale.invoice}`,
      `Customer: ${sale.customer}`,
      `Date: ${sale.date}`,
      `Method: ${sale.method}`,
      `Items: ${sale.items}`,
      `Amount: $${Number(sale.amount).toFixed(2)}`,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sale.invoice}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-[#f4f7f5] text-slate-900">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 p-6 md:p-8 overflow-x-auto">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950">
              Sales
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Create new sales and manage invoices.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>New Sale</span>
          </button>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-7">
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#16a34a] text-white flex items-center justify-center shrink-0">
              <PackagePlus className="w-6 h-6" strokeWidth={2} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Sales</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                ${stats.totalSales.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#f59e0b] text-white flex items-center justify-center shrink-0">
              <Package className="w-6 h-6" strokeWidth={2} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Today Sales</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                ${stats.todaySales.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#2563eb] text-white flex items-center justify-center shrink-0">
              <Box className="w-6 h-6" strokeWidth={2} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Invoices</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                {stats.invoicesCount}
              </p>
            </div>
          </div>
        </div>

        {/* Recent Sales Table Card */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 md:p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Sales</h2>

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
                {sales.map((sale, index) => (
                  <tr
                    key={sale.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-3 text-slate-600 font-medium">
                      {index + 1}
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-slate-900">
                      {sale.invoice}
                    </td>
                    <td className="py-3.5 px-3 text-slate-800 font-medium">
                      {sale.customer}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-slate-900">
                      ${Number(sale.amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 font-medium">
                      {sale.method}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500">{sale.date}</td>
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
                          title="Download Invoice"
                          onClick={() => handleDownloadInvoice(sale)}
                          className="w-7 h-7 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-center transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" strokeWidth={2.3} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* New Sale Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">New Sale</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSale} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.customer}
                  onChange={(e) =>
                    setFormData({ ...formData, customer: e.target.value })
                  }
                  placeholder="e.g. Halima Warsame"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.amount}
                    onChange={(e) =>
                      setFormData({ ...formData, amount: e.target.value })
                    }
                    placeholder="50.00"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Method
                  </label>
                  <select
                    value={formData.method}
                    onChange={(e) =>
                      setFormData({ ...formData, method: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Mobile">Mobile</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Items / Note
                </label>
                <input
                  type="text"
                  value={formData.items}
                  onChange={(e) =>
                    setFormData({ ...formData, items: e.target.value })
                  }
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer"
                >
                  Save Sale
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Invoice Modal */}
      {selectedSale && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                Invoice {selectedSale.invoice}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedSale(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm border-t border-b border-slate-100 py-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold">{selectedSale.customer}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{selectedSale.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Method:</span>
                <span>{selectedSale.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Items:</span>
                <span>{selectedSale.items}</span>
              </div>
              <div className="flex justify-between text-base pt-1">
                <span className="font-semibold text-slate-700">Amount:</span>
                <span className="font-extrabold text-[#16a34a]">
                  ${Number(selectedSale.amount).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => handleDownloadInvoice(selectedSale)}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#16a34a] text-white cursor-pointer"
              >
                Download
              </button>
              <button
                type="button"
                onClick={() => setSelectedSale(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
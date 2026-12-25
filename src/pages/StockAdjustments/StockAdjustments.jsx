import React, { useMemo, useState } from "react";
import {
  Plus,
  Box,
  TrendingUp,
  TrendingDown,
  Eye,
  Trash2,
  X,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

const initialAdjustments = [
  {
    id: 1,
    product: "Avocado (Hass)",
    type: "Increase",
    qty: 50,
    reason: "Stock count",
    date: "Dec 22, 2026",
  },
  {
    id: 2,
    product: "Avocado (Large)",
    type: "Decrease",
    qty: -10,
    reason: "Damaged",
    date: "Dec 22, 2026",
  },
  {
    id: 3,
    product: "Avocado (Fresh)",
    type: "Decrease",
    qty: -5,
    reason: "Expired",
    date: "Dec 23, 2026",
  },
];

export default function StockAdjustments() {
  const [sidebarTab, setSidebarTab] = useState("stock-adjustments");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [adjustments, setAdjustments] = useState(initialAdjustments);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const [formData, setFormData] = useState({
    product: "Avocado (Hass)",
    type: "Increase",
    qty: "",
    reason: "Stock count",
    date: "Dec 26, 2026",
  });

  const stats = useMemo(() => {
    const extraCount = adjustments.length - initialAdjustments.length;
    const extraIncrease = adjustments.filter(
      (a) => !initialAdjustments.some((i) => i.id === a.id) && a.type === "Increase"
    ).length;
    const extraDecrease = adjustments.filter(
      (a) => !initialAdjustments.some((i) => i.id === a.id) && a.type === "Decrease"
    ).length;

    return {
      total: 12 + extraCount,
      increased: 7 + extraIncrease,
      decreased: 5 + extraDecrease,
    };
  }, [adjustments]);

  const handleAddAdjustment = (e) => {
    e.preventDefault();
    const rawQty = Math.abs(Number(formData.qty));
    if (!formData.product.trim() || !rawQty) return;

    const signedQty = formData.type === "Increase" ? rawQty : -rawQty;
    const newItem = {
      id: Date.now(),
      product: formData.product.trim(),
      type: formData.type,
      qty: signedQty,
      reason: formData.reason.trim() || "Correction",
      date: formData.date.trim() || "Dec 26, 2026",
    };

    setAdjustments((prev) => [newItem, ...prev]);
    setFormData({
      product: "Avocado (Hass)",
      type: "Increase",
      qty: "",
      reason: "Stock count",
      date: "Dec 26, 2026",
    });
    setIsModalOpen(false);
  };

  const handleDelete = (id) => {
    setAdjustments((prev) => prev.filter((item) => item.id !== id));
    if (selectedItem?.id === id) setSelectedItem(null);
  };

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={sidebarTab}
        setActiveTab={setSidebarTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-[#f8faf9] p-5 md:p-8 overflow-y-auto text-slate-900">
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

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>New Adjustment</span>
            </button>
          </div>

          {/* 3 KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#2563eb] text-white flex items-center justify-center shrink-0">
                <Box className="w-6 h-6" strokeWidth={2} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Total Adjustments
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {stats.total}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                <TrendingUp className="w-6 h-6" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Increased
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {stats.increased}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#ef4444] text-white flex items-center justify-center shrink-0">
                <TrendingDown className="w-6 h-6" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Decreased
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {stats.decreased}
                </p>
              </div>
            </div>
          </div>

          {/* Adjustment History Table Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 md:p-6">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">
              Adjustment History
            </h2>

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
                  {adjustments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-9 text-center text-slate-500 text-sm"
                      >
                        No adjustments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    adjustments.map((item, idx) => {
                      const isIncrease = item.type === "Increase";
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-3.5 px-3 font-medium text-slate-600">
                            {idx + 1}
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
                            {item.date}
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                title="View Adjustment"
                                onClick={() => setSelectedItem(item)}
                                className="w-7 h-7 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white flex items-center justify-center transition cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" strokeWidth={2.3} />
                              </button>
                              <button
                                type="button"
                                title="Delete Adjustment"
                                onClick={() => handleDelete(item.id)}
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
          </div>
        </div>
      </div>

      {/* New Adjustment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                New Adjustment
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAdjustment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Product
                </label>
                <input
                  type="text"
                  required
                  value={formData.product}
                  onChange={(e) =>
                    setFormData({ ...formData, product: e.target.value })
                  }
                  placeholder="Avocado (Hass)"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) =>
                      setFormData({ ...formData, type: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Increase">Increase</option>
                    <option value="Decrease">Decrease</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.qty}
                    onChange={(e) =>
                      setFormData({ ...formData, qty: e.target.value })
                    }
                    placeholder="20"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Reason
                  </label>
                  <input
                    type="text"
                    value={formData.reason}
                    onChange={(e) =>
                      setFormData({ ...formData, reason: e.target.value })
                    }
                    placeholder="Stock count / Damaged"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Date
                  </label>
                  <input
                    type="text"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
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
                  Save Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Adjustment Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Adjustment Details
              </h2>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm border-t border-b border-slate-100 py-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Product:</span>
                <span className="font-semibold">{selectedItem.product}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Type:</span>
                <span className="font-semibold">{selectedItem.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Qty:</span>
                <span className="font-bold">
                  {selectedItem.qty > 0 ? `+${selectedItem.qty}` : selectedItem.qty}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Reason:</span>
                <span>{selectedItem.reason}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{selectedItem.date}</span>
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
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
import React, { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

const initialReturns = [
  {
    id: 1,
    returnNo: "RT-001",
    type: "Customer",
    product: "Avocado (Fresh)",
    qty: 5,
    date: "Dec 22, 2026",
    status: "Approved",
  },
  {
    id: 2,
    returnNo: "RT-002",
    type: "Supplier",
    product: "Avocado (Hass)",
    qty: 10,
    date: "Dec 21, 2026",
    status: "Pending",
  },
  {
    id: 3,
    returnNo: "RT-003",
    type: "Customer",
    product: "Avocado (Large)",
    qty: 2,
    date: "Dec 20, 2026",
    status: "Approved",
  },
];

export default function Returns() {
  const [sidebarTab, setSidebarTab] = useState("returns");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [returnsList, setReturnsList] = useState(initialReturns);
  const [activeTab, setActiveTab] = useState("customer"); // 'customer' | 'supplier'
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    type: "Customer",
    product: "Avocado (Fresh)",
    qty: "",
    date: "Dec 26, 2026",
    status: "Pending",
  });

  const filteredReturns = useMemo(() => {
    const targetType = activeTab === "customer" ? "Customer" : "Supplier";
    return returnsList.filter((item) => item.type === targetType);
  }, [returnsList, activeTab]);

  const handleOpenModal = () => {
    setFormData({
      type: activeTab === "customer" ? "Customer" : "Supplier",
      product: "Avocado (Fresh)",
      qty: "",
      date: "Dec 26, 2026",
      status: "Pending",
    });
    setIsModalOpen(true);
  };

  const handleAddReturn = (e) => {
    e.preventDefault();
    if (!formData.product.trim() || !formData.qty) return;

    const nextNum = String(returnsList.length + 1).padStart(3, "0");
    const newItem = {
      id: Date.now(),
      returnNo: `RT-${nextNum}`,
      type: formData.type,
      product: formData.product.trim(),
      qty: Number(formData.qty),
      date: formData.date || "Dec 26, 2026",
      status: formData.status,
    };

    setReturnsList((prev) => [newItem, ...prev]);
    setActiveTab(formData.type === "Supplier" ? "supplier" : "customer");
    setIsModalOpen(false);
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
                Returns
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Manage returned items from customers or to suppliers.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>New Return</span>
            </button>
          </div>

          {/* Sub Tabs */}
          <div className="flex items-center gap-2.5 mb-6">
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

          {/* Table Card */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[650px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-800 font-bold">
                    <th className="py-4 px-5 w-14">#</th>
                    <th className="py-4 px-5">Return No.</th>
                    <th className="py-4 px-5">Type</th>
                    <th className="py-4 px-5">Product</th>
                    <th className="py-4 px-5">Qty</th>
                    <th className="py-4 px-5">Date</th>
                    <th className="py-4 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReturns.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-slate-500 text-sm"
                      >
                        No returns found for this tab.
                      </td>
                    </tr>
                  ) : (
                    filteredReturns.map((item, idx) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-4 px-5 font-medium text-slate-600">
                          {idx + 1}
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
                          {item.product}
                        </td>
                        <td className="py-4 px-5 font-semibold text-slate-900">
                          {item.qty}
                        </td>
                        <td className="py-4 px-5 text-slate-600">
                          {item.date}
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
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* New Return Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">New Return</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddReturn} className="space-y-4">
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
                    <option value="Customer">Customer</option>
                    <option value="Supplier">Supplier</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                  </select>
                </div>
              </div>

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
                  placeholder="Avocado (Fresh)"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    placeholder="5"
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
                  Save Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
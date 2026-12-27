import React, { useCallback, useEffect, useState } from "react";
import { Plus, X, Trash2, RefreshCw } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import {
  getAllCategories,
  createCategory,
  deleteCategory,
} from "../../api/categoriesApi";

const AVOCADO_IMAGE_URL =
  "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=400&q=80";

const initialForm = {
  name: "",
  items: "",
  image: AVOCADO_IMAGE_URL,
};

export default function Categories() {
  const [sidebarTab, setSidebarTab] = useState("categories");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(initialForm);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const list = await getAllCategories();
      setCategories(Array.isArray(list) ? list : []);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Categories lama soo aqrin karin."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const showToast = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    if (!trimmedName) return;

    const payload = {
      name: trimmedName,
      items: Math.max(0, Number(formData.items) || 0),
      image: formData.image.trim() || AVOCADO_IMAGE_URL,
    };

    setSubmitting(true);
    setErrorMsg("");
    try {
      const created = await createCategory(payload);
      setCategories((prev) => [created, ...prev]);
      setFormData(initialForm);
      setIsModalOpen(false);
      showToast("Category waa la kaydiyay.");
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Category lama kaydin karin."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!id) return;
    setDeletingId(id);
    setErrorMsg("");
    try {
      await deleteCategory(id);
      setCategories((prev) =>
        prev.filter((c) => (c._id || c.id) !== id)
      );
      showToast("Category waa la tirtiray.");
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          "Category lama tirtiri karin."
      );
    } finally {
      setDeletingId(null);
    }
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
                Categories
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Manage product categories.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={fetchCategories}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setIsModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                <span>Add Category</span>
              </button>
            </div>
          </div>

          {successMsg && (
            <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center justify-between">
              <span>{successMsg}</span>
              <button
                type="button"
                onClick={() => setSuccessMsg("")}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 flex items-center justify-between">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg("")}
                className="text-rose-600 hover:text-rose-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Categories Grid */}
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-sm text-slate-500">
              Soo raraya categories...
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-sm text-slate-500">
              Weli category lama kaydin. Riix &ldquo;Add Category&rdquo; si aad u
              bilowdo.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat) => {
                const catId = cat._id || cat.id;
                return (
                  <div
                    key={catId}
                    className="relative bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition p-6 flex flex-col items-center justify-center text-center min-h-[215px] group"
                  >
                    <button
                      type="button"
                      disabled={deletingId === catId}
                      onClick={() => handleDeleteCategory(catId)}
                      title="Delete Category"
                      className="opacity-0 group-hover:opacity-100 disabled:opacity-50 transition absolute top-3.5 right-3.5 w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="w-24 h-24 rounded-2xl overflow-hidden mb-4 flex items-center justify-center bg-emerald-50/60">
                      <img
                        src={cat.image || AVOCADO_IMAGE_URL}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = AVOCADO_IMAGE_URL;
                        }}
                      />
                    </div>

                    <h2 className="text-lg font-extrabold text-slate-900">
                      {cat.name}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                      {cat.items ?? 0} Items
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Add Category
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g. Medium Avocado"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Items Count
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.items}
                  onChange={(e) =>
                    setFormData({ ...formData, items: e.target.value })
                  }
                  placeholder="50"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={formData.image}
                  onChange={(e) =>
                    setFormData({ ...formData, image: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
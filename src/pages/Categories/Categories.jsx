import React, { useState } from "react";
import { Plus, X, Trash2 } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

const AVOCADO_IMAGE_URL =
  "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=400&q=80";

const initialCategories = [
  {
    id: 1,
    name: "Fresh Avocado",
    items: 120,
    image: AVOCADO_IMAGE_URL,
  },
  {
    id: 2,
    name: "Hass Avocado",
    items: 85,
    image: AVOCADO_IMAGE_URL,
  },
  {
    id: 3,
    name: "Organic Avocado",
    items: 60,
    image: AVOCADO_IMAGE_URL,
  },
  {
    id: 4,
    name: "Large Avocado",
    items: 40,
    image: AVOCADO_IMAGE_URL,
  },
  {
    id: 5,
    name: "Small Avocado",
    items: 75,
    image: AVOCADO_IMAGE_URL,
  },
  {
    id: 6,
    name: "Ripe Avocado",
    items: 30,
    image: AVOCADO_IMAGE_URL,
  },
];

export default function Categories() {
  const [sidebarTab, setSidebarTab] = useState("categories");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [categories, setCategories] = useState(initialCategories);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    items: "",
    image: AVOCADO_IMAGE_URL,
  });

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    const newCat = {
      id: Date.now(),
      name: formData.name.trim(),
      items: Math.max(0, Number(formData.items) || 0),
      image: formData.image.trim() || AVOCADO_IMAGE_URL,
    };

    setCategories((prev) => [...prev, newCat]);
    setFormData({ name: "", items: "", image: AVOCADO_IMAGE_URL });
    setIsModalOpen(false);
  };

  const handleDeleteCategory = (id) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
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

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-sm px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Add Category</span>
            </button>
          </div>

          {/* Categories Grid (3 columns on desktop like the image) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="relative bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition p-6 flex flex-col items-center justify-center text-center min-h-[215px] group"
              >
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  title="Delete Category"
                  className="opacity-0 group-hover:opacity-100 transition absolute top-3.5 right-3.5 w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center cursor-pointer"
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
                  {cat.items} Items
                </p>
              </div>
            ))}
          </div>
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
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#16a34a] hover:bg-[#15803d] text-white cursor-pointer"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
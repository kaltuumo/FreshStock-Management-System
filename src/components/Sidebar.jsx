import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  PlusSquare,
  MinusSquare,
  Package,
  ShoppingCart,
  Layers,
  Truck,
  Users,
  Wallet,
  ClipboardList,
  Undo2,
  TrendingUp,
  BarChart2,
  Bell,
  Settings,
  LogOut,
  Leaf,
} from "lucide-react";
import { clearAuthSession } from "../routes/ProtectedRoute";

const menuGroups = [
  {
    title: "MAIN MENU",
    items: [
      { id: "dashboard", label: "Dashboard", icon: Home, path: "/dashboard" },
      { id: "stock-in", label: "Stock In", icon: PlusSquare, path: "/stock-in" },
      { id: "stock-out", label: "Stock Out", icon: MinusSquare, path: "/stock-out" },
      { id: "inventory", label: "Inventory", icon: Package, path: "/inventory" },
      { id: "sales", label: "Sales", icon: ShoppingCart, path: "/sales" },
      { id: "categories", label: "Categories", icon: Layers, path: "/categories" },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { id: "suppliers", label: "Suppliers", icon: Truck, path: "/suppliers" },
      { id: "customers", label: "Customers", icon: Users, path: "/customers" },
      { id: "expenses", label: "Expenses", icon: Wallet, path: "/expenses" },
      { id: "stock-adjustments", label: "Stock Adjustments", icon: ClipboardList, path: "/stock-adjustments" },
      { id: "returns", label: "Returns", icon: Undo2, path: "/returns" },
    ],
  },
  {
    title: "FINANCIAL & REPORTS",
    items: [
      { id: "profit-loss", label: "Profit & Loss", icon: TrendingUp, path: "/profit-loss" },
      { id: "reports", label: "Reports", icon: BarChart2, path: "/reports" },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { id: "notifications", label: "Notifications", icon: Bell, path: "/notifications" },
      { id: "settings", label: "Users & Settings", icon: Settings, path: "/settings" },
    ],
  },
];

export default function Sidebar({ activeTab, setActiveTab }) {
  const navigate = useNavigate();

  const handleSelect = (item) => {
    setActiveTab?.(item.id);
    if (item.path) {
      navigate(item.path);
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="w-64 min-h-screen bg-[#00441b] text-white flex flex-col justify-between shrink-0 overflow-y-auto">
      <div className="p-4">
        {/* Logo Section */}
        <div className="flex items-center gap-3 px-2 mb-6 mt-1">
          <div className="w-10 h-10 rounded-full bg-[#2e9c3f] flex items-center justify-center text-2xl shadow-sm shrink-0">
            🥑
          </div>
          <div>
            <h1 className="font-bold text-[15px] tracking-wide leading-tight text-white">
              AVOCADO STOCK
            </h1>
            <p className="font-normal text-[11px] text-emerald-100/80 leading-tight mt-0.5">
              Management System
            </p>
          </div>
        </div>

        {/* Navigation Groups */}
        <nav className="space-y-5">
          {menuGroups.map((group) => (
            <div key={group.title}>
              <h2 className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[#4ade80]/90 uppercase">
                {group.title}
              </h2>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#00c853] text-white shadow-md"
                          : "text-white/90 hover:bg-white/10"
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Card & Log Out */}
      <div className="p-4 pt-2 space-y-3">
        {/* Beder School System Card */}
        <div className="bg-[#064e23] border border-white/10 rounded-xl p-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#22c55e] flex items-center justify-center shrink-0">
            <Leaf className="w-4 h-4 text-[#00441b]" strokeWidth={2.5} />
          </div>
          <div className="overflow-hidden">
            <p className="text-[12.5px] font-semibold text-white truncate">
              Avacado Management System
            </p>
            <p className="text-[10px] text-emerald-100/70 truncate">
              Smart Stock. Better Business.
            </p>
          </div>
        </div>

        {/* Log Out Button */}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-red-600/90 text-white font-medium text-xs tracking-wide py-2.5 rounded-lg transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" strokeWidth={2} />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
}
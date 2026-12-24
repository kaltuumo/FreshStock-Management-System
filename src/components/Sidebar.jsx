import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Home,
  PlusSquare,
  MinusSquare,
  Package,
  Truck,
  Users,
  Wallet,
  BarChart3,
  FileText,
  Settings,
  LogOut,
} from "lucide-react";
import { clearAuthSession } from "../routes/ProtectedRoute";

const menuItems = [
  { id: "dashboard", label: "Dashboard", icon: Home, path: "/dashboard" },
  { id: "stock-in", label: "Stock In", icon: PlusSquare, path: "/stock-in" },
  { id: "stock-out", label: "Stock Out", icon: MinusSquare, path: "/stock-out" },
  { id: "inventory", label: "Inventory", icon: Package, path: "/inventory" },
  { id: "suppliers", label: "Suppliers", icon: Truck, path: "/suppliers" },
  { id: "customers", label: "Customers", icon: Users, path: "/customers" },
  { id: "expenses", label: "Expenses", icon: Wallet, path: "/expenses" },
  { id: "profit-loss", label: "Profit & Loss", icon: BarChart3, path: "/profit-loss" },
  { id: "reports", label: "Reports", icon: FileText, path: "/reports" },
  { id: "settings", label: "Users & Settings", icon: Settings, path: "/settings" },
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
    <aside className="w-64 min-h-screen bg-[#073b1d] text-white flex flex-col justify-between relative overflow-hidden shrink-0">
      <div className="p-5 relative z-10">
        <div className="flex items-center gap-3 mb-7">
          <div className="w-11 h-11 rounded-full bg-[#12552b] flex items-center justify-center text-2xl shadow-md">
            🥑
          </div>
          <div>
            <h1 className="font-medium text-[15px] tracking-[0.16em] leading-relaxed text-white">
              AVOCADO STOCK
            </h1>
            <p className="font-normal text-[11px] tracking-[0.08em] leading-relaxed text-white">
              Management System
            </p>
          </div>
        </div>

        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl text-sm font-normal tracking-[0.06em] leading-relaxed text-white transition-all cursor-pointer ${
                  isActive ? "bg-[#22c55e] shadow-md" : "hover:bg-white/10"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-white" strokeWidth={1.8} />
                <span className="text-white font-normal tracking-[0.06em]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-5 pt-2 relative z-10 bg-gradient-to-t from-[#052914] via-[#073b1d]/95 to-transparent">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-medium text-sm tracking-[0.1em] py-2.5 rounded-xl transition shadow-md cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-white" strokeWidth={1.8} />
          <span className="text-white font-medium tracking-[0.1em]">Log Out</span>
        </button>
      </div>
    </aside>
  );
}
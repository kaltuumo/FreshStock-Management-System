import React, { useState } from "react";
import { CheckCheck, Package, ShoppingCart, Box, AlertTriangle } from "lucide-react";
import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";

const initialNotifications = [
  {
    id: 1,
    title: "Low Stock Alert",
    message: "Avocado (Large) is running low (only 10 left).",
    time: "2 min ago",
    unread: true,
    type: "low-stock",
  },
  {
    id: 2,
    title: "New Sale",
    message: "A new sale of $50.00 has been recorded.",
    time: "10 min ago",
    unread: false,
    type: "sale",
  },
  {
    id: 3,
    title: "Stock In Completed",
    message: "500 Avocado added to stock.",
    time: "30 min ago",
    unread: false,
    type: "stock-in",
  },
  {
    id: 4,
    title: "Expiry Alert",
    message: "20 Avocado items will expire in 3 days.",
    time: "1 hour ago",
    unread: false,
    type: "expiry",
  },
];

const iconConfig = {
  "low-stock": {
    icon: Package,
    boxClass: "bg-[#16a34a] text-white",
  },
  sale: {
    icon: ShoppingCart,
    boxClass: "bg-[#2563eb] text-white",
  },
  "stock-in": {
    icon: Box,
    boxClass: "bg-[#f59e0b] text-white",
  },
  expiry: {
    icon: AlertTriangle,
    boxClass: "bg-[#ef4444] text-white",
  },
};

export default function Notifications() {
  const [sidebarTab, setSidebarTab] = useState("notifications");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);

  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleToggleRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: !n.unread } : n))
    );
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
                Notifications
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                System alerts and important updates.
              </p>
            </div>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 font-semibold text-sm px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm transition cursor-pointer shrink-0"
            >
              <CheckCheck className="w-4 h-4 text-slate-700" strokeWidth={2.2} />
              <span>Mark All Read</span>
            </button>
          </div>

          {/* Notifications List */}
          <div className="space-y-3.5">
            {notifications.map((item) => {
              const cfg = iconConfig[item.type] || iconConfig["low-stock"];
              const Icon = cfg.icon;

              return (
                <div
                  key={item.id}
                  onClick={() => handleToggleRead(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleToggleRead(item.id);
                    }
                  }}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow transition px-5 py-4 flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${cfg.boxClass}`}
                    >
                      <Icon className="w-6 h-6" strokeWidth={2} />
                    </div>

                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900 truncate">
                        {item.title}
                      </h2>
                      <p className="text-sm text-slate-500 mt-0.5 truncate">
                        {item.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-medium text-slate-400">
                      {item.time}
                    </span>
                    {item.unread && (
                      <span
                        className="w-2.5 h-2.5 rounded-full bg-[#ef4444]"
                        title="Unread"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
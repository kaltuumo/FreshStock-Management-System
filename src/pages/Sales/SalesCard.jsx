import React from "react";
import { PackagePlus, Package, Box } from "lucide-react";

export default function SalesCard({ stats, salesCount = 0 }) {
  const cards = [
    {
      title: "Total Sales",
      value: `$${Number(stats?.totalSales || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
      })}`,
      icon: PackagePlus,
      iconBg: "bg-[#16a34a]",
    },
    {
      title: "Today Sales",
      value: `$${Number(stats?.todaySales || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
      })}`,
      icon: Package,
      iconBg: "bg-[#f59e0b]",
    },
    {
      title: "Invoices",
      value: stats?.invoicesCount ?? salesCount,
      icon: Box,
      iconBg: "bg-[#2563eb]",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-7">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm flex items-center gap-4"
          >
            <div
              className={`w-12 h-12 rounded-xl ${card.iconBg} text-white flex items-center justify-center shrink-0`}
            >
              <Icon className="w-6 h-6" strokeWidth={2} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{card.title}</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                {card.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
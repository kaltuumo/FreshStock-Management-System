import React from "react";
import { Box, TrendingUp, TrendingDown } from "lucide-react";

export default function AdjustmentCard({ stats, adjustmentsCount = 0 }) {
  const cards = [
    {
      title: "Total Adjustments",
      value: stats?.total ?? adjustmentsCount,
      icon: Box,
      iconBg: "bg-[#2563eb]",
    },
    {
      title: "Increased",
      value: stats?.increased ?? 0,
      icon: TrendingUp,
      iconBg: "bg-[#16a34a]",
    },
    {
      title: "Decreased",
      value: stats?.decreased ?? 0,
      icon: TrendingDown,
      iconBg: "bg-[#ef4444]",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4"
          >
            <div
              className={`w-12 h-12 rounded-xl ${card.iconBg} text-white flex items-center justify-center shrink-0`}
            >
              <Icon className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {card.title}
              </p>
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
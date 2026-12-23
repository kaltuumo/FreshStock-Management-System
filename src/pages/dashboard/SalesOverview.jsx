import React from 'react';
import { BarChart2, ChevronDown } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const defaultSalesData = [
  { month: 'Jul', sales: 380 },
  { month: 'Aug', sales: 680 },
  { month: 'Sep', sales: 1020 },
  { month: 'Oct', sales: 720 },
  { month: 'Nov', sales: 1060 },
  { month: 'Dec', sales: 1220 },
];

export default function SalesOverview({ data = defaultSalesData }) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-[#16a34a]" />
          <h3 className="font-bold text-gray-900 text-base">Sales Overview</h3>
        </div>
        <button
          type="button"
          className="flex items-center gap-1.5 bg-gray-100 text-gray-700 text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-gray-200 cursor-pointer"
        >
          <span>Last 6 Months</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6b7280' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#6b7280' }}
            />
            <Tooltip />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="#16a34a"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#salesFill)"
              dot={{ r: 4, fill: '#16a34a', strokeWidth: 2, stroke: '#fff' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
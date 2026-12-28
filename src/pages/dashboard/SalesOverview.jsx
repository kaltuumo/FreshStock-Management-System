import React, { useState } from 'react';
import { BarChart2 } from 'lucide-react';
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
  { label: 'Dec 22', sales: 21, returns: 6 },
  { label: 'Dec 23', sales: 29, returns: 9 },
  { label: 'Dec 24', sales: 19, returns: 5 },
  { label: 'Dec 25', sales: 31, returns: 8 },
  { label: 'Dec 26', sales: 23, returns: 6 },
  { label: 'Dec 27', sales: 25, returns: 7 },
];

export default function SalesOverview({ data = defaultSalesData }) {
  const [period, setPeriod] = useState('7 Days');

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-[#16a34a]" />
          <h3 className="font-bold text-gray-900 text-base">Sales Overview</h3>
        </div>

        <div className="flex items-center gap-1.5">
          {['7 Days', '30 Days', 'This Month'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPeriod(tab)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                period === tab
                  ? 'bg-[#e6f9ed] text-[#0b7a3e] border border-[#c6efd5]'
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-4 text-xs text-gray-600 mb-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#16a34a]" />
          Sales
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
          Returns
        </span>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="returnsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis
              dataKey="label"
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
              strokeWidth={2.5}
              fill="url(#salesFill)"
              dot={{ r: 3.5, fill: '#16a34a', strokeWidth: 2, stroke: '#fff' }}
            />
            <Area
              type="monotone"
              dataKey="returns"
              stroke="#f59e0b"
              strokeWidth={2}
              fill="url(#returnsFill)"
              dot={{ r: 3, fill: '#f59e0b', strokeWidth: 2, stroke: '#fff' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
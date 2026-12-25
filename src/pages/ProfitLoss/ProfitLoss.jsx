import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import { Plus, ChevronDown, RefreshCw } from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE_URL || 'https://fresh-stock-management-system-api.vercel.app/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function extractDateKey(item) {
  const raw =
    item?.createdDate ||
    item?.date ||
    (item?.createdAt ? String(item.createdAt).slice(0, 10) : '');
  return String(raw || '').slice(0, 10);
}

function isWithinPeriod(dateStr, period, refDateStr) {
  if (period === 'all-time' || !dateStr) return true;
  const target = new Date(`${dateStr}T00:00:00`);
  const ref = new Date(`${refDateStr}T00:00:00`);
  if (Number.isNaN(target.getTime()) || Number.isNaN(ref.getTime())) return true;

  if (period === 'this-month') {
    return (
      target.getFullYear() === ref.getFullYear() &&
      target.getMonth() === ref.getMonth()
    );
  }

  if (period === 'this-week') {
    const diffDays = (ref.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 7;
  }

  return true;
}

export default function ProfitLoss() {
  const [activeTab, setActiveTab] = useState('profit-loss');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [period, setPeriod] = useState('this-month');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const [liveSummary, setLiveSummary] = useState({
    totalRevenue: 0,
    totalCostOfGoods: 0,
    grossProfit: 0,
    totalExpenses: 0,
    netProfit: 0,
  });
  const [stockOutList, setStockOutList] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProfitLossData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [liveRes, stockOutRes, expensesRes] = await Promise.all([
        apiClient.get('/profitloss/calculate-live'),
        apiClient.get('/stockout/all-stockout'),
        apiClient.get('/expenses/all-expenses'),
      ]);

      const liveData = liveRes.data?.data || {};
      setLiveSummary({
        totalRevenue: Number(liveData.totalRevenue) || 0,
        totalCostOfGoods: Number(liveData.totalCostOfGoods) || 0,
        grossProfit: Number(liveData.grossProfit) || 0,
        totalExpenses: Number(liveData.totalExpenses) || 0,
        netProfit: Number(liveData.netProfit) || 0,
      });

      setStockOutList(
        Array.isArray(stockOutRes.data?.data) ? stockOutRes.data.data : []
      );
      setExpensesList(
        Array.isArray(expensesRes.data?.data) ? expensesRes.data.data : []
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta Profit & Loss ee database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfitLossData();
  }, [fetchProfitLossData]);

  const { totalSales, totalExpenses, netProfit, points } = useMemo(() => {
    const allDates = [
      ...stockOutList.map(extractDateKey),
      ...expensesList.map(extractDateKey),
    ].filter(Boolean);
    const latestDate =
      allDates.sort().reverse()[0] || new Date().toISOString().slice(0, 10);

    const filteredSales = stockOutList.filter((item) =>
      isWithinPeriod(extractDateKey(item), period, latestDate)
    );
    const filteredExpenses = expensesList.filter((item) =>
      isWithinPeriod(extractDateKey(item), period, latestDate)
    );

    const salesFromRows = filteredSales.reduce(
      (sum, row) =>
        sum +
        Number(
          row.totalAmount ??
            (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0)
        ),
      0
    );
    const expensesFromRows = filteredExpenses.reduce(
      (sum, row) => sum + (Number(row.amount) || 0),
      0
    );

    // All-time wuxuu si toos ah u adeegsanayaa live calculation-ka backend-ka
    const finalSales =
      period === 'all-time' ? liveSummary.totalRevenue : salesFromRows;
    const finalExpenses =
      period === 'all-time' ? liveSummary.totalExpenses : expensesFromRows;
    const finalNet =
      period === 'all-time'
        ? liveSummary.netProfit
        : finalSales - finalExpenses;

    // Build chart points grouped by date
    const bucketMap = new Map();

    filteredSales.forEach((row) => {
      const key = extractDateKey(row) || 'Unknown';
      const current = bucketMap.get(key) || { label: key, sales: 0, expenses: 0 };
      const amt = Number(
        row.totalAmount ??
          (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0)
      );
      current.sales += amt;
      bucketMap.set(key, current);
    });

    filteredExpenses.forEach((row) => {
      const key = extractDateKey(row) || 'Unknown';
      const current = bucketMap.get(key) || { label: key, sales: 0, expenses: 0 };
      current.expenses += Number(row.amount) || 0;
      bucketMap.set(key, current);
    });

    const series = Array.from(bucketMap.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    );

    return {
      totalSales: finalSales,
      totalExpenses: finalExpenses,
      netProfit: finalNet,
      points: series,
    };
  }, [stockOutList, expensesList, liveSummary, period]);

  // SVG chart coordinate math
  const width = 760;
  const height = 250;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 22;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxY = useMemo(() => {
    const highest = Math.max(
      100,
      ...points.map((p) => Math.max(p.sales, p.expenses)),
      totalSales,
      totalExpenses
    );
    return Math.ceil(highest / 100) * 100;
  }, [points, totalSales, totalExpenses]);

  const coords = useMemo(() => {
    return points.map((pt, idx) => {
      const x =
        points.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (points.length - 1)) * plotW;
      const ySales = padTop + plotH - (pt.sales / maxY) * plotH;
      const yExpenses = padTop + plotH - (pt.expenses / maxY) * plotH;
      return { ...pt, x, ySales, yExpenses };
    });
  }, [points, maxY, plotW, plotH]);

  const salesLine = coords.map((c) => `${c.x},${c.ySales}`).join(' ');
  const expensesLine = coords.map((c) => `${c.x},${c.yExpenses}`).join(' ');

  const salesArea =
    coords.length > 0
      ? `M ${coords[0].x} ${padTop + plotH} ` +
        coords.map((c) => `L ${c.x} ${c.ySales}`).join(' ') +
        ` L ${coords[coords.length - 1].x} ${padTop + plotH} Z`
      : '';

  const expensesArea =
    coords.length > 0
      ? `M ${coords[0].x} ${padTop + plotH} ` +
        coords.map((c) => `L ${c.x} ${c.yExpenses}`).join(' ') +
        ` L ${coords[coords.length - 1].x} ${padTop + plotH} Z`
      : '';

  const yTicks = useMemo(() => {
    const step = maxY / 4;
    return [0, step, step * 2, step * 3, maxY].map((v) => Math.round(v));
  }, [maxY]);

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-white p-5 md:p-7 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#16a34a] text-white flex items-center justify-center shadow-sm shrink-0">
              <Plus className="w-6 h-6" strokeWidth={2.6} />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#072916] leading-tight">
                Profit &amp; Loss
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                Live business performance from database
              </p>
            </div>
          </div>

          {/* Period Filter & Refresh */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={fetchProfitLossData}
              disabled={loading}
              className="inline-flex items-center gap-2 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <div className="relative">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="appearance-none bg-white border border-gray-200 hover:border-gray-300 rounded-xl pl-4 pr-10 py-2.5 text-sm font-semibold text-gray-800 shadow-sm outline-none focus:ring-2 focus:ring-[#16a34a]/25 cursor-pointer"
              >
                <option value="this-month">This Month</option>
                <option value="this-week">This Week</option>
                <option value="all-time">All Time</option>
              </select>
              <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-[#e8f8ee] border border-[#cdeed9] rounded-2xl p-6 shadow-sm">
            <p className="text-sm font-bold text-gray-800">Total Sales</p>
            <p className="text-3xl font-extrabold text-[#072916] mt-2">
              {loading ? '...' : `$${totalSales.toLocaleString()}`}
            </p>
          </div>

          <div className="bg-[#eaf3ff] border border-[#d2e5ff] rounded-2xl p-6 shadow-sm">
            <p className="text-sm font-bold text-gray-800">Total Expenses</p>
            <p className="text-3xl font-extrabold text-[#072916] mt-2">
              {loading ? '...' : `$${totalExpenses.toLocaleString()}`}
            </p>
          </div>

          <div className="bg-[#f3ecff] border border-[#e3d5ff] rounded-2xl p-6 shadow-sm">
            <p className="text-sm font-bold text-gray-800">Net Profit</p>
            <p
              className={`text-3xl font-extrabold mt-2 ${
                netProfit >= 0 ? 'text-[#072916]' : 'text-[#dc2626]'
              }`}
            >
              {loading
                ? '...'
                : `${netProfit < 0 ? '-' : ''}$${Math.abs(netProfit).toLocaleString()}`}
            </p>
          </div>
        </div>

        {/* Chart Card */}
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm p-5 md:p-6">
          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mb-4 text-sm font-bold text-gray-800">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#16a34a]" />
              Sales
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#3b82f6]" />
              Expenses
            </span>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-gray-500">
              Soo raraya chart-ka database-ka...
            </div>
          ) : points.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-500">
              Xog chart ah looma helin muddadan la doortay.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full min-w-[520px] h-auto select-none"
                role="img"
                aria-label="Sales vs Expenses chart"
              >
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#16a34a" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#16a34a" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="expensesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines & Y Labels */}
                {yTicks.map((tick) => {
                  const y = padTop + plotH - (tick / maxY) * plotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={width - padRight}
                        y2={y}
                        stroke="#e5e7eb"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-gray-500 text-[12px] font-medium"
                      >
                        {tick === 0 ? '0' : `${Math.round(tick / 1000 * 10) / 10}k`}
                      </text>
                    </g>
                  );
                })}

                {/* Areas */}
                {expensesArea && (
                  <path d={expensesArea} fill="url(#expensesGrad)" />
                )}
                {salesArea && <path d={salesArea} fill="url(#salesGrad)" />}

                {/* Lines */}
                <polyline
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={expensesLine}
                />
                <polyline
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={salesLine}
                />

                {/* Points & X Labels */}
                {coords.map((c, idx) => (
                  <g
                    key={c.label}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={c.x}
                      cy={c.yExpenses}
                      r={hoveredIdx === idx ? 6 : 4.5}
                      fill="#3b82f6"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <circle
                      cx={c.x}
                      cy={c.ySales}
                      r={hoveredIdx === idx ? 6.5 : 5}
                      fill="#16a34a"
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={c.x}
                      y={height - 10}
                      textAnchor="middle"
                      className="fill-gray-700 text-[12px] font-semibold"
                    >
                      {c.label}
                    </text>
                  </g>
                ))}

                {/* Hover Tooltip */}
                {hoveredIdx !== null && coords[hoveredIdx] && (
                  <g
                    transform={`translate(${Math.min(
                      Math.max(coords[hoveredIdx].x - 75, padLeft),
                      width - padRight - 150
                    )}, ${padTop})`}
                  >
                    <rect
                      width="150"
                      height="52"
                      rx="10"
                      fill="#072916"
                      opacity="0.94"
                    />
                    <text
                      x="12"
                      y="20"
                      className="fill-white text-[11px] font-bold"
                    >
                      {coords[hoveredIdx].label}
                    </text>
                    <text
                      x="12"
                      y="38"
                      className="fill-[#86efac] text-[11px] font-semibold"
                    >
                      Sales: ${coords[hoveredIdx].sales.toLocaleString()} · Exp: $
                      {coords[hoveredIdx].expenses.toLocaleString()}
                    </text>
                  </g>
                )}
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
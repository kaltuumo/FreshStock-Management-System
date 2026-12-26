import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import {
  TrendingUp,
  Box,
  Wallet,
  Calendar,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://fresh-stock-management-system-api.vercel.app/api';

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

const toSafeNumber = (val, fallback = 0) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]/g, '').trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : fallback;
  }
  return fallback;
};

const extractList = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  }
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload.result)) return payload.result;
  return [];
};

const getSaleAmount = (item) => {
  const direct =
    item?.amount ??
    item?.totalAmount ??
    item?.totalCost ??
    item?.amountPaid ??
    item?.total;

  if (direct !== undefined && direct !== null && direct !== '') {
    return toSafeNumber(direct, 0);
  }

  const qty = toSafeNumber(item?.quantity ?? item?.qty ?? 0, 0);
  const unitPrice = toSafeNumber(item?.unitPrice ?? item?.price ?? 0, 0);
  return qty * unitPrice;
};

const getExpenseAmount = (item) =>
  toSafeNumber(
    item?.amount ??
      item?.total ??
      item?.totalAmount ??
      item?.cost ??
      item?.price ??
      item?.value ??
      0,
    0
  );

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

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export default function ProfitLoss() {
  const [activeTab, setActiveTab] = useState('profit-loss');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [period, setPeriod] = useState('this-month');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const [salesList, setSalesList] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [apiSalesTotal, setApiSalesTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProfitLossData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [salesRes, expensesRes] = await Promise.all([
        apiClient.get('/sales/all-sales'),
        apiClient.get('/expenses/all-expenses'),
      ]);

      const salesPayload = salesRes.data;
      const validSales = extractList(salesPayload, ['sales', 'history']).filter(
        (row) => String(row?.status || '').toLowerCase() !== 'cancelled'
      );

      const expensesRows = extractList(expensesRes.data, ['expenses']);

      const statsTotalSales = salesPayload?.stats?.totalSales;
      setApiSalesTotal(
        statsTotalSales !== undefined ? toSafeNumber(statsTotalSales, 0) : null
      );

      setSalesList(validSales);
      setExpensesList(expensesRows);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta Sales ama Expenses ee database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfitLossData();
  }, [fetchProfitLossData]);

  const { totalRevenue, totalExpenses, netProfit, points } = useMemo(() => {
    const allDates = [
      ...salesList.map(extractDateKey),
      ...expensesList.map(extractDateKey),
    ].filter(Boolean);

    const latestDate =
      allDates.sort().reverse()[0] || new Date().toISOString().slice(0, 10);

    const filteredSales = salesList.filter((item) =>
      isWithinPeriod(extractDateKey(item), period, latestDate)
    );
    const filteredExpenses = expensesList.filter((item) =>
      isWithinPeriod(extractDateKey(item), period, latestDate)
    );

    const salesFromRows = filteredSales.reduce(
      (sum, row) => sum + getSaleAmount(row),
      0
    );
    const expensesFromRows = filteredExpenses.reduce(
      (sum, row) => sum + getExpenseAmount(row),
      0
    );

    const finalRevenue =
      period === 'all-time' && apiSalesTotal !== null
        ? apiSalesTotal
        : salesFromRows;
    const finalExpenses = expensesFromRows;
    const finalNet = finalRevenue - finalExpenses;

    const bucketMap = new Map();

    const getBucketKey = (dateStr) => {
      if (!dateStr) return 'Current';
      if (period === 'this-week') return dateStr;
      const d = new Date(`${dateStr}T00:00:00`);
      if (Number.isNaN(d.getTime())) return dateStr;
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    };

    const getBucketLabel = (key) => {
      if (period === 'this-week' || key === 'Current') return key;
      const parts = key.split('-');
      const monthIdx = Number(parts[1]) - 1;
      return MONTH_LABELS[monthIdx] || key;
    };

    filteredSales.forEach((row) => {
      const dateStr = extractDateKey(row);
      const key = getBucketKey(dateStr);
      const current = bucketMap.get(key) || {
        key,
        label: getBucketLabel(key),
        sales: 0,
        expenses: 0,
        profit: 0,
      };
      current.sales += getSaleAmount(row);
      bucketMap.set(key, current);
    });

    filteredExpenses.forEach((row) => {
      const dateStr = extractDateKey(row);
      const key = getBucketKey(dateStr);
      const current = bucketMap.get(key) || {
        key,
        label: getBucketLabel(key),
        sales: 0,
        expenses: 0,
        profit: 0,
      };
      current.expenses += getExpenseAmount(row);
      bucketMap.set(key, current);
    });

    const series = Array.from(bucketMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .map((item) => ({
        ...item,
        profit: item.sales - item.expenses,
      }));

    return {
      totalRevenue: finalRevenue,
      totalExpenses: finalExpenses,
      netProfit: finalNet,
      points: series,
    };
  }, [salesList, expensesList, apiSalesTotal, period]);

  // SVG Profit Trend chart math
  const width = 620;
  const height = 240;
  const padLeft = 52;
  const padRight = 22;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { minY, maxY } = useMemo(() => {
    const vals = points.map((p) => p.profit);
    const highest = Math.max(250, ...vals, totalRevenue, 0);
    const lowest = Math.min(0, ...vals, netProfit);
    const roundedMax = Math.ceil(highest / 250) * 250;
    const roundedMin = Math.floor(lowest / 250) * 250;
    return { minY: roundedMin, maxY: roundedMax };
  }, [points, totalRevenue, netProfit]);

  const spanY = Math.max(maxY - minY, 250);

  const coords = useMemo(() => {
    return points.map((pt, idx) => {
      const x =
        points.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (points.length - 1)) * plotW;
      const y = padTop + plotH - ((pt.profit - minY) / spanY) * plotH;
      return { ...pt, x, y };
    });
  }, [points, minY, spanY, plotW, plotH]);

  const trendLine = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const baselineY = padTop + plotH - ((0 - minY) / spanY) * plotH;

  const trendArea =
    coords.length > 0
      ? `M ${coords[0].x} ${baselineY} ` +
        coords.map((c) => `L ${c.x} ${c.y}`).join(' ') +
        ` L ${coords[coords.length - 1].x} ${baselineY} Z`
      : '';

  const yTicks = useMemo(() => {
    const ticks = [];
    for (let v = minY; v <= maxY; v += 250) {
      ticks.push(v);
    }
    if (ticks.length > 7) {
      const step = Math.ceil((maxY - minY) / 5);
      const compact = [];
      for (let v = minY; v <= maxY; v += step) compact.push(v);
      return compact;
    }
    return ticks;
  }, [minY, maxY]);

  const formatMoney = (val) =>
    `${val < 0 ? '-' : ''}$${Math.abs(Number(val) || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-[#f8faf9] p-5 md:p-8 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight leading-tight">
              Profit &amp; Loss
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              View your business profit and loss statement.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={fetchProfitLossData}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh</span>
            </button>

            <div className="relative">
              <Calendar className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="appearance-none bg-white border border-gray-200 hover:border-gray-300 rounded-xl pl-10 pr-10 py-2.5 text-sm font-semibold text-gray-800 shadow-sm outline-none focus:ring-2 focus:ring-[#16a34a]/25 cursor-pointer"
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#22c55e] text-white flex items-center justify-center shrink-0 shadow-sm">
              <TrendingUp className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">
                Total Revenue (Sales)
              </p>
              <p className="text-2xl font-extrabold text-[#0f172a] mt-0.5">
                {loading ? '...' : formatMoney(totalRevenue)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#ef4444] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Box className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">
                Total Expenses
              </p>
              <p className="text-2xl font-extrabold text-[#0f172a] mt-0.5">
                {loading ? '...' : formatMoney(totalExpenses)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#16a34a] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Wallet className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">Net Profit</p>
              <p
                className={`text-2xl font-extrabold mt-0.5 ${
                  netProfit >= 0 ? 'text-[#0f172a]' : 'text-[#dc2626]'
                }`}
              >
                {loading ? '...' : formatMoney(netProfit)}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Section: Profit Trend (8 cols) + Summary (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 md:p-6">
            <h2 className="text-lg font-extrabold text-[#0f172a] mb-4">
              Profit Trend
            </h2>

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
                  className="w-full min-w-[480px] h-auto select-none"
                  role="img"
                  aria-label="Profit trend chart"
                >
                  <defs>
                    <linearGradient id="profitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#16a34a" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#16a34a" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {yTicks.map((tick) => {
                    const y = padTop + plotH - ((tick - minY) / spanY) * plotH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={width - padRight}
                          y2={y}
                          stroke="#edf2f7"
                        />
                        <text
                          x={padLeft - 10}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-gray-500 text-[11px] font-medium"
                        >
                          {tick.toLocaleString()}
                        </text>
                      </g>
                    );
                  })}

                  {trendArea && (
                    <path d={trendArea} fill="url(#profitAreaGrad)" />
                  )}

                  <polyline
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={trendLine}
                  />

                  {coords.map((c, idx) => (
                    <g
                      key={c.key}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={hoveredIdx === idx ? 6 : 4}
                        fill="#16a34a"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <text
                        x={c.x}
                        y={height - 8}
                        textAnchor="middle"
                        className="fill-gray-600 text-[11px] font-semibold"
                      >
                        {c.label}
                      </text>
                    </g>
                  ))}

                  {hoveredIdx !== null && coords[hoveredIdx] && (
                    <g
                      transform={`translate(${Math.min(
                        Math.max(coords[hoveredIdx].x - 82, padLeft),
                        width - padRight - 164
                      )}, ${padTop})`}
                    >
                      <rect
                        width="164"
                        height="48"
                        rx="10"
                        fill="#072916"
                        opacity="0.95"
                      />
                      <text
                        x="12"
                        y="19"
                        className="fill-white text-[11px] font-bold"
                      >
                        {coords[hoveredIdx].label}
                      </text>
                      <text
                        x="12"
                        y="36"
                        className="fill-[#86efac] text-[11px] font-semibold"
                      >
                        Profit: {formatMoney(coords[hoveredIdx].profit)}
                      </text>
                    </g>
                  )}
                </svg>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 md:p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-[#0f172a] mb-6">
                Summary
              </h2>

              <div className="divide-y divide-gray-100 text-sm">
                <div className="py-4 flex items-center justify-between">
                  <span className="font-semibold text-gray-600">
                    Revenue (Sales):
                  </span>
                  <span className="font-extrabold text-[#0f172a]">
                    {loading ? '...' : formatMoney(totalRevenue)}
                  </span>
                </div>

                <div className="py-4 flex items-center justify-between">
                  <span className="font-semibold text-gray-600">Expenses:</span>
                  <span className="font-extrabold text-[#0f172a]">
                    {loading ? '...' : formatMoney(totalExpenses)}
                  </span>
                </div>

                <div className="py-4 flex items-center justify-between">
                  <span className="font-semibold text-gray-600">
                    Net Profit:
                  </span>
                  <span
                    className={`font-extrabold ${
                      netProfit >= 0 ? 'text-[#16a34a]' : 'text-[#dc2626]'
                    }`}
                  >
                    {loading ? '...' : formatMoney(netProfit)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import { getSales } from '../../api/salesApi';
import { getAllExpenses } from '../../api/expensesApi';
import { returnsApi } from '../../api/returnsApi';
import {
  TrendingUp,
  Box,
  Wallet,
  Calendar,
  ChevronDown,
  RefreshCw,
  FileText,
  Trophy,
  CheckCircle2,
  BarChart3,
  X,
} from 'lucide-react';

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatDisplayDate(isoDate) {
  const parts = String(isoDate || '').split('-');
  if (parts.length !== 3) return '1-Dec-2026';
  const [year, monthStr, dayStr] = parts;
  const monthIdx = Math.min(11, Math.max(0, Number(monthStr) - 1));
  return `${Number(dayStr) || 1}-${MONTHS[monthIdx]}-${year}`;
}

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

const normalizeStatus = (row) =>
  String(row?.status ?? row?.returnStatus ?? row?.approvalStatus ?? '')
    .trim()
    .toLowerCase();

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

const getReturnAmount = (item) =>
  toSafeNumber(
    item?.refundAmount ??
      item?.returnAmount ??
      item?.amount ??
      item?.totalAmount ??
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

function isWithinDateRange(dateStr, startDate, endDate, enabled) {
  if (!enabled || !dateStr) return true;
  if (startDate && dateStr < startDate) return false;
  if (endDate && dateStr > endDate) return false;
  return true;
}

export default function ProfitLoss() {
  const [activeTab, setActiveTab] = useState('profit-loss');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-26');
  const [applyDateFilter, setApplyDateFilter] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [rangeTab, setRangeTab] = useState('7d');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const [salesList, setSalesList] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [returnsList, setReturnsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const rangeLabel = useMemo(
    () => `${formatDisplayDate(startDate)} → ${formatDisplayDate(endDate)}`,
    [startDate, endDate]
  );

  const fetchProfitLossData = useCallback(async () => {
    setLoading(true);
    setError('');

    const [salesSettled, expensesSettled, returnsSettled] =
      await Promise.allSettled([
        getSales(),
        getAllExpenses(),
        returnsApi?.getAllReturns ? returnsApi.getAllReturns() : Promise.resolve([]),
      ]);

    if (
      salesSettled.status === 'rejected' &&
      expensesSettled.status === 'rejected'
    ) {
      setError('Waa la waayay xogta Sales ama Expenses ee database-ka.');
      setLoading(false);
      return;
    }

    const validSales =
      salesSettled.status === 'fulfilled'
        ? extractList(salesSettled.value, ['sales', 'history', 'items']).filter(
            (row) => normalizeStatus(row) !== 'cancelled'
          )
        : [];

    const expensesRows =
      expensesSettled.status === 'fulfilled'
        ? extractList(expensesSettled.value, ['expenses', 'items']).filter(
            (row) => normalizeStatus(row) !== 'cancelled'
          )
        : [];

    const returnsRows =
      returnsSettled.status === 'fulfilled'
        ? extractList(returnsSettled.value, ['returns', 'items'])
        : [];

    setSalesList(validSales);
    setExpensesList(expensesRows);
    setReturnsList(returnsRows);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchProfitLossData();
  }, [fetchProfitLossData]);

  const { grossSales, cancelledReturns, netSales, totalExpenses, netProfit, points } =
    useMemo(() => {
      const filteredSales = salesList.filter((item) =>
        isWithinDateRange(extractDateKey(item), startDate, endDate, applyDateFilter)
      );
      const filteredExpenses = expensesList.filter((item) =>
        isWithinDateRange(extractDateKey(item), startDate, endDate, applyDateFilter)
      );
      const filteredCancelledReturns = returnsList.filter(
        (item) =>
          normalizeStatus(item) === 'cancelled' &&
          isWithinDateRange(extractDateKey(item), startDate, endDate, applyDateFilter)
      );

      const gross = filteredSales.reduce((sum, row) => sum + getSaleAmount(row), 0);
      const cancelledAmt = filteredCancelledReturns.reduce(
        (sum, row) => sum + getReturnAmount(row),
        0
      );

      // Net Sales = Gross Sales - Cancelled Returns
      const finalNetSales = Math.max(0, gross - cancelledAmt);

      // Total Expenses = All expenses from getAllExpenses()
      const finalExpenses = filteredExpenses.reduce(
        (sum, row) => sum + getExpenseAmount(row),
        0
      );

      // Net Profit = Net Sales - Total Expenses
      const finalNet = finalNetSales - finalExpenses;

      const dayCount = rangeTab === '30d' ? 30 : rangeTab === 'month' ? 14 : 7;
      const endObj = new Date(`${endDate || '2026-12-26'}T12:00:00`);
      const baseEnd = Number.isNaN(endObj.getTime()) ? new Date() : endObj;

      const salesByDay = new Map();
      filteredSales.forEach((row) => {
        const k = extractDateKey(row);
        if (k) salesByDay.set(k, (salesByDay.get(k) || 0) + getSaleAmount(row));
      });

      const returnsByDay = new Map();
      returnsList.forEach((row) => {
        const k = extractDateKey(row);
        if (k) returnsByDay.set(k, (returnsByDay.get(k) || 0) + getReturnAmount(row));
      });

      const series = [];
      for (let i = dayCount - 1; i >= 0; i -= 1) {
        const d = new Date(baseEnd);
        d.setDate(baseEnd.getDate() - i);
        const iso = d.toISOString().slice(0, 10);
        const label = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
        series.push({
          key: iso,
          label,
          sales: salesByDay.get(iso) || 0,
          returns: returnsByDay.get(iso) || 0,
        });
      }

      return {
        grossSales: gross,
        cancelledReturns: cancelledAmt,
        netSales: finalNetSales,
        totalExpenses: finalExpenses,
        netProfit: finalNet,
        points: series,
      };
    }, [salesList, expensesList, returnsList, startDate, endDate, applyDateFilter, rangeTab]);

  const width = 680;
  const height = 240;
  const padLeft = 46;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    const peak = Math.max(
      250,
      ...points.map((p) => Math.max(p.sales, p.returns)),
      netSales,
      totalExpenses
    );
    return Math.ceil(peak / 50) * 50;
  }, [points, netSales, totalExpenses]);

  const yTicks = useMemo(() => {
    const step = Math.max(50, Math.round(maxVal / 5 / 50) * 50);
    const ticks = [];
    for (let v = 0; v <= maxVal; v += step) ticks.push(v);
    return ticks;
  }, [maxVal]);

  const coords = useMemo(
    () =>
      points.map((pt, idx) => {
        const x =
          points.length === 1
            ? padLeft + plotW / 2
            : padLeft + (idx / (points.length - 1)) * plotW;
        const salesY = padTop + plotH - (pt.sales / maxVal) * plotH;
        const returnsY = padTop + plotH - (pt.returns / maxVal) * plotH;
        return { ...pt, x, salesY, returnsY };
      }),
    [points, maxVal, plotW, plotH]
  );

  const salesLine = coords.map((c) => `${c.x},${c.salesY}`).join(' ');
  const returnsLine = coords.map((c) => `${c.x},${c.returnsY}`).join(' ');
  const baselineY = padTop + plotH;

  const salesArea =
    coords.length > 0
      ? `M ${coords[0].x} ${baselineY} ` +
        coords.map((c) => `L ${c.x} ${c.salesY}`).join(' ') +
        ` L ${coords[coords.length - 1].x} ${baselineY} Z`
      : '';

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

      <div className="flex-1 min-w-0 bg-[#f8faf9] p-5 md:p-7 overflow-y-auto">
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Clean Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[#0f172a] tracking-tight leading-tight">
              Profit &amp; Loss
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              View your business profit and loss statement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              onClick={fetchProfitLossData}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs px-3.5 py-2.5 rounded-xl shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setDatePickerOpen((prev) => !prev)}
                className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-800 shadow-sm hover:bg-gray-50 cursor-pointer"
              >
                <Calendar className="w-4 h-4 text-[#16a34a]" />
                <span>{applyDateFilter ? rangeLabel : 'All Dates'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
              </button>

              {datePickerOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-gray-200 shadow-xl p-4 z-40">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-[#073b1d] uppercase tracking-wider">
                      Select Date Range
                    </span>
                    <button
                      type="button"
                      onClick={() => setDatePickerOpen(false)}
                      className="text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-gray-600 mb-1">
                        From
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (!v) return;
                          setStartDate(v);
                          if (v > endDate) setEndDate(v);
                        }}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-600 mb-1">
                        To
                      </label>
                      <input
                        type="date"
                        min={startDate}
                        value={endDate}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (!v) return;
                          setEndDate(v);
                          if (v < startDate) setStartDate(v);
                        }}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setApplyDateFilter(true);
                        setDatePickerOpen(false);
                      }}
                      className="bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-xs py-2 rounded-xl cursor-pointer"
                    >
                      Apply Range
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setApplyDateFilter(false);
                        setDatePickerOpen(false);
                      }}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs py-2 rounded-xl cursor-pointer"
                    >
                      Show All Dates
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        {/* 3 KPI Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/50 shadow-sm p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#16a34a] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <TrendingUp className="w-6 h-6" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500 truncate">
                    Net Sales
                  </p>
                  <p className="text-2xl font-extrabold text-[#0f172a] tabular-nums mt-0.5">
                    {loading ? '...' : formatMoney(netSales)}
                  </p>
                  <p className="text-[11px] font-medium text-gray-400 mt-0.5 truncate">
                    {formatMoney(grossSales)} − {formatMoney(cancelledReturns)} cancelled
                  </p>
                </div>
              </div>
              <svg viewBox="0 0 96 34" className="w-24 h-8 shrink-0" fill="none">
                <path
                  d="M2 28 C 22 25, 30 12, 48 18 C 66 24, 76 8, 94 12 L 94 34 L 2 34 Z"
                  fill="rgba(22,163,74,0.14)"
                />
                <path
                  d="M2 28 C 22 25, 30 12, 48 18 C 66 24, 76 8, 94 12"
                  stroke="#16a34a"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="rounded-3xl border border-rose-100 bg-gradient-to-br from-white via-white to-rose-50/50 shadow-sm p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#ef4444] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Box className="w-6 h-6" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500 truncate">
                    Total Expenses
                  </p>
                  <p className="text-2xl font-extrabold text-[#0f172a] tabular-nums mt-0.5">
                    {loading ? '...' : formatMoney(totalExpenses)}
                  </p>
                  <p className="text-[11px] font-semibold text-rose-500 mt-0.5">
                    Operating &amp; stock costs
                  </p>
                </div>
              </div>
              <svg viewBox="0 0 96 34" className="w-24 h-8 shrink-0" fill="none">
                <path
                  d="M2 14 C 22 18, 36 26, 56 20 C 72 15, 82 24, 94 22 L 94 34 L 2 34 Z"
                  fill="rgba(239,68,68,0.14)"
                />
                <path
                  d="M2 14 C 22 18, 36 26, 56 20 C 72 15, 82 24, 94 22"
                  stroke="#ef4444"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50/50 shadow-sm p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#16a34a] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Wallet className="w-6 h-6" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500 truncate">
                    Net Profit
                  </p>
                  <p
                    className={`text-2xl font-extrabold tabular-nums mt-0.5 ${
                      netProfit >= 0 ? 'text-[#0f172a]' : 'text-[#dc2626]'
                    }`}
                  >
                    {loading ? '...' : formatMoney(netProfit)}
                  </p>
                  <p className="text-[11px] font-semibold text-[#16a34a] mt-0.5">
                    Net Sales − Expenses
                  </p>
                </div>
              </div>
              <svg viewBox="0 0 96 34" className="w-24 h-8 shrink-0" fill="none">
                <path
                  d="M2 26 C 20 22, 34 15, 52 19 C 70 23, 82 9, 94 11 L 94 34 L 2 34 Z"
                  fill="rgba(22,163,74,0.14)"
                />
                <path
                  d="M2 26 C 20 22, 34 15, 52 19 C 70 23, 82 9, 94 11"
                  stroke="#16a34a"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </section>

        {/* Bottom Section: Profit Trend (8 cols) + Summary (4 cols) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-8 bg-white rounded-3xl border border-gray-100 shadow-sm p-5 md:p-6 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#16a34a] flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-extrabold text-[#0f172a]">
                  Profit Trend
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center bg-gray-100 p-1 rounded-full text-xs font-semibold">
                  {[
                    { id: '7d', label: '7 Days' },
                    { id: '30d', label: '30 Days' },
                    { id: 'month', label: 'This Month' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRangeTab(tab.id)}
                      className={`px-3 py-1 rounded-full transition cursor-pointer ${
                        rangeTab === tab.id
                          ? 'bg-[#16a34a] text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3 text-xs font-semibold text-gray-600 ml-1">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
                    Sales
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b]" />
                    Returns
                  </span>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center py-16 text-sm text-gray-500">
                Soo raraya chart-ka database-ka...
              </div>
            ) : (
              <div className="w-full overflow-x-auto my-auto">
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full min-w-[500px] h-auto select-none"
                  role="img"
                  aria-label="Profit trend chart"
                >
                  <defs>
                    <linearGradient id="salesTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#16a34a" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#16a34a" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {yTicks.map((tick) => {
                    const y = padTop + plotH - (tick / maxVal) * plotH;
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
                          className="fill-gray-400 text-[11px] font-medium"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {salesArea && <path d={salesArea} fill="url(#salesTrendGrad)" />}

                  <polyline
                    fill="none"
                    stroke="#16a34a"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={salesLine}
                  />

                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={returnsLine}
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
                        cy={c.salesY}
                        r={hoveredIdx === idx ? 6 : 4}
                        fill="#16a34a"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                      <circle
                        cx={c.x}
                        cy={c.returnsY}
                        r={hoveredIdx === idx ? 5 : 3.5}
                        fill="#f59e0b"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text
                        x={c.x}
                        y={height - 8}
                        textAnchor="middle"
                        className="fill-gray-500 text-[11px] font-medium"
                      >
                        {c.label}
                      </text>
                    </g>
                  ))}

                  {hoveredIdx !== null && coords[hoveredIdx] && (
                    <g
                      transform={`translate(${Math.min(
                        Math.max(coords[hoveredIdx].x - 86, padLeft),
                        width - padRight - 172
                      )}, ${padTop})`}
                    >
                      <rect
                        width="172"
                        height="54"
                        rx="12"
                        fill="#072916"
                        opacity="0.95"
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
                        Sales: {formatMoney(coords[hoveredIdx].sales)} • Ret:{' '}
                        {formatMoney(coords[hoveredIdx].returns)}
                      </text>
                    </g>
                  )}
                </svg>
              </div>
            )}
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-gray-100 shadow-sm p-5 md:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#16a34a] flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-extrabold text-[#0f172a]">
                  Summary
                </h2>
              </div>

              <div className="divide-y divide-gray-100 text-sm">
                <div className="py-3.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 font-semibold text-gray-700">
                    <TrendingUp className="w-4 h-4 text-[#16a34a]" />
                    Net Sales:
                  </span>
                  <span className="font-extrabold text-[#0f172a] tabular-nums">
                    {loading ? '...' : formatMoney(netSales)}
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 font-semibold text-gray-700">
                    <Wallet className="w-4 h-4 text-[#16a34a]" />
                    Expenses:
                  </span>
                  <span className="font-extrabold text-[#0f172a] tabular-nums">
                    {loading ? '...' : formatMoney(totalExpenses)}
                  </span>
                </div>

                <div className="py-3.5 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 font-semibold text-gray-700">
                    <Trophy className="w-4 h-4 text-[#f59e0b]" />
                    Net Profit:
                  </span>
                  <span
                    className={`font-extrabold tabular-nums ${
                      netProfit >= 0 ? 'text-[#16a34a]' : 'text-[#dc2626]'
                    }`}
                  >
                    {loading ? '...' : formatMoney(netProfit)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-emerald-50/90 border border-emerald-100 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-[#16a34a] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#073b1d] truncate">
                    {netProfit >= 0
                      ? 'Your business is on track!'
                      : 'Expenses exceed net sales'}
                  </p>
                  <p className="text-[11px] text-emerald-700/80 truncate">
                    Keep up the great work.
                  </p>
                </div>
              </div>
              <div className="flex items-end gap-0.5 h-6 shrink-0">
                <span className="w-1.5 h-2.5 rounded-full bg-emerald-300" />
                <span className="w-1.5 h-4 rounded-full bg-emerald-500" />
                <span className="w-1.5 h-6 rounded-full bg-emerald-700" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
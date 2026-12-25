import React, { useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import ProfitSummary from './ProfitSummary';
import RecentActivities from './RecentActivities';
import Topbar from '../../components/Topbar';
import StateCard from './StateCard';
import {
  Calendar,
  ChevronDown,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  X,
} from 'lucide-react';

const MONTHS = [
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

function formatDisplayDate(isoDate) {
  const parts = String(isoDate || '').split('-');
  if (parts.length !== 3) return '1-Dec-2026';
  const [year, monthStr, dayStr] = parts;
  const monthIdx = Math.min(11, Math.max(0, Number(monthStr) - 1));
  const dayNum = Number(dayStr) || 1;
  return `${dayNum}-${MONTHS[monthIdx]}-${year}`;
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Date range: 1-Dec-2026 -> 26-Dec-2026
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-26');
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const rangeLabel = useMemo(
    () => `${formatDisplayDate(startDate)} → ${formatDisplayDate(endDate)}`,
    [startDate, endDate]
  );

  const filterPayload = useMemo(() => {
    const [year, month, day] = String(endDate || '2026-12-26')
      .split('-')
      .map(Number);
    return {
      startDate,
      endDate,
      date: endDate,
      year: year || 2026,
      month: month || 12,
      day: day || 26,
    };
  }, [startDate, endDate]);

  return (
    <div className="min-h-screen flex bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 bg-[#f8faf9] p-5 md:p-7 overflow-y-auto">
        {/* Top Navbar */}
        <Topbar setSidebarOpen={setSidebarOpen} />

        {/* Greeting Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#073b1d]">
              Welcome back, Admin!
            </h2>
            <p className="text-sm text-gray-600 mt-0.5 flex items-center gap-1.5">
              Here&apos;s your business overview today. <span>🥑</span>
            </p>
          </div>

          {/* Full-Year Date Range Picker (e.g. 1-Dec-2026 -> 26-Dec-2026) */}
          <div className="relative self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setDatePickerOpen((prev) => !prev)}
              className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-xl text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[#16a34a]" />
              <span>Period: {rangeLabel}</span>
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
                      From (Bilowga)
                    </label>
                    <input
                      type="date"
                      min="2020-01-01"
                      max="2035-12-31"
                      value={startDate}
                      onChange={(e) => {
                        const nextStart = e.target.value;
                        if (!nextStart) return;
                        setStartDate(nextStart);
                        if (endDate && nextStart > endDate) {
                          setEndDate(nextStart);
                        }
                      }}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#16a34a]/30"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-600 mb-1">
                      To (Dhammaadka)
                    </label>
                    <input
                      type="date"
                      min={startDate || '2020-01-01'}
                      max="2035-12-31"
                      value={endDate}
                      onChange={(e) => {
                        const nextEnd = e.target.value;
                        if (!nextEnd) return;
                        setEndDate(nextEnd);
                        if (startDate && nextEnd < startDate) {
                          setStartDate(nextEnd);
                        }
                      }}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#16a34a]/30"
                    />
                  </div>
                </div>

                {/* Quick presets */}
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate('2026-12-01');
                      setEndDate('2026-12-26');
                    }}
                    className="text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-[#0c5c32] py-1.5 rounded-lg cursor-pointer"
                  >
                    1-Dec → 26-Dec-2026
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate('2026-01-01');
                      setEndDate('2026-12-31');
                    }}
                    className="text-[11px] font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 py-1.5 rounded-lg cursor-pointer"
                  >
                    Full Year 2026
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setDatePickerOpen(false)}
                  className="mt-3 w-full bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-xs py-2 rounded-xl transition cursor-pointer"
                >
                  Apply Range
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="mb-6">
          <StateCard dateFilter={filterPayload} />
        </div>

        {/* Charts / Activities & Profit Summary Row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
          <div className="lg:col-span-7">
            <RecentActivities dateFilter={filterPayload} />
          </div>
          <div className="lg:col-span-5">
            <ProfitSummary dateFilter={filterPayload} />
          </div>
        </section>

        {/* Bottom Row */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#16a34a] flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">Total Revenue</p>
              <p className="text-2xl font-extrabold text-[#0f172a] mt-0.5">$20.00</p>
              <p className="text-[11px] text-gray-400">{rangeLabel}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#16a34a] flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">Total Expenses</p>
              <p className="text-2xl font-extrabold text-[#0f172a] mt-0.5">$20.00</p>
              <p className="text-[11px] text-gray-400">{rangeLabel}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#16a34a] flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">Net Profit</p>
              <p className="text-2xl font-extrabold text-[#0f172a] mt-0.5">$0.00</p>
              <p className="text-[11px] text-gray-400">{rangeLabel}</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
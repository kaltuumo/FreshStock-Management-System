import React, { useMemo, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import StateCard from './StateCard';
import RecentActivities from './RecentActivities';
import ProfitSummary from './ProfitSummary';
import FinancialCards from './FinancialCards';
import { Calendar, ChevronDown, X } from 'lucide-react';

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

  const [dashboardStats, setDashboardStats] = useState({
    totalStockIn: 0,
    totalSalesQty: 0,
    totalStockOut: 0,
    currentStock: 0,
  });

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
      <div className="flex-1 min-w-0 bg-[#f8faf9] p-5 md:p-7 overflow-y-auto">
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

          {/* Full-Year Date Range Picker */}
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

        {/* KPI Cards */}
        <div className="mb-6">
          <StateCard
            dateFilter={filterPayload}
            onStatsChange={setDashboardStats}
          />
        </div>

        {/* Recent Activities & Profit Summary Row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch mb-6">
          <div className="lg:col-span-6 min-w-0 flex">
            <div className="w-full [&>div]:max-w-none [&>div]:h-full">
              <RecentActivities
                dateFilter={filterPayload}
                limit={5}
                onViewAll={() => setActiveTab('activities')}
              />
            </div>
          </div>

          <div className="lg:col-span-6 min-w-0 flex">
            <div className="w-full [&>div]:h-full">
              <ProfitSummary
                dateFilter={filterPayload}
                currentStock={dashboardStats.currentStock}
              />
            </div>
          </div>
        </section>

        {/* Bottom Financial Cards */}
        <FinancialCards
          rangeLabel={rangeLabel}
          dateFilter={filterPayload}
        />
      </div>
    </div>
  );
}
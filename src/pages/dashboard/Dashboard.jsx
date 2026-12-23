import React, { useState } from 'react';
import Sidebar from '../../components/Sidebar';
import SalesOverview from './SalesOverview';
import ProfitSummary from './ProfitSummary';
import RecentActivities from './RecentActivities';
import FreshAvocadoBanner from './FreshAvocadoBanner';
import Topbar from '../../components/Topbar';
import StateCard from './StateCard';
import {
  Search,
  Bell,
  ChevronDown,
  Calendar,
  PackagePlus,
  PackageMinus,
  Box,
  BadgeDollarSign,
  TrendingUp,
  Menu,
} from 'lucide-react';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 p-5 md:p-7 overflow-y-auto">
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

          <button
            type="button"
            className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-xl text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 self-start sm:self-auto cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-gray-600" />
            <span>Today: Dec 22, 2026</span>
            <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
          </button>
        </div>

        {/* 4 KPI Cards */}
      
          <StateCard/>

        {/* Charts Row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
          <div className="lg:col-span-7">
            {/* <SalesOverview /> */}
                        <RecentActivities />

          </div>
          <div className="lg:col-span-5">
            <ProfitSummary />
          </div>
        </section>

        {/* Bottom Row */}
       
      </div>
    </div>
  );
}
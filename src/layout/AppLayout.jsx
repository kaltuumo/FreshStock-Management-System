import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

export default function AppLayout({
  activeTab,
  setActiveTab,
  contentClassName = 'bg-white',
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex items-stretch bg-[#f4f7f5] relative">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

      <div className={`flex-1 min-w-0 p-5 md:p-7 overflow-y-auto ${contentClassName}`}>
        <Topbar setSidebarOpen={setSidebarOpen} />
        {children}
      </div>
    </div>
  );
}
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import {
  Plus,
  Download,
  ChevronDown,
  TrendingUp,
  Box,
  BarChart3,
  Receipt,
  UserCheck,
  BarChart2,
  RefreshCw,
  X,
  Printer,
} from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://fresh-stock-management-system-api.vercel.app/api';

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

function formatDate(item) {
  return (
    item?.createdDate ||
    item?.date ||
    (item?.createdAt ? String(item.createdAt).slice(0, 10) : '-')
  );
}

export default function Reports() {
  const [activeTab, setActiveTab] = useState('reports');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeReportId, setActiveReportId] = useState(null);

  const [stockInList, setStockInList] = useState([]);
  const [stockOutList, setStockOutList] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [customersList, setCustomersList] = useState([]);
  const [profitLossList, setProfitLossList] = useState([]);
  const [liveProfitLoss, setLiveProfitLoss] = useState({
    totalRevenue: 0,
    totalCostOfGoods: 0,
    grossProfit: 0,
    totalExpenses: 0,
    netProfit: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAllReportsData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [
        stockInRes,
        stockOutRes,
        expensesRes,
        customersRes,
        livePlRes,
        allPlRes,
      ] = await Promise.allSettled([
        apiClient.get('/stockin/all-stockin'),
        apiClient.get('/stockout/all-stockout'),
        apiClient.get('/expenses/all-expenses'),
        apiClient.get('/customers/all-customers'),
        apiClient.get('/profitloss/calculate-live'),
        apiClient.get('/profitloss/all-profitloss'),
      ]);

      const failed = [];

      if (stockInRes.status === 'fulfilled') {
        const rows = stockInRes.value.data?.data;
        setStockInList(Array.isArray(rows) ? rows : []);
      } else {
        failed.push('Stock In');
      }

      if (stockOutRes.status === 'fulfilled') {
        const rows = stockOutRes.value.data?.data;
        setStockOutList(Array.isArray(rows) ? rows : []);
      } else {
        failed.push('Stock Out');
      }

      if (expensesRes.status === 'fulfilled') {
        const rows = expensesRes.value.data?.data;
        setExpensesList(Array.isArray(rows) ? rows : []);
      } else {
        failed.push('Expenses');
      }

      if (customersRes.status === 'fulfilled') {
        const rows = customersRes.value.data?.data;
        setCustomersList(Array.isArray(rows) ? rows : []);
      } else {
        failed.push('Customers');
      }

      if (livePlRes.status === 'fulfilled') {
        const d = livePlRes.value.data?.data || {};
        setLiveProfitLoss({
          totalRevenue: Number(d.totalRevenue) || 0,
          totalCostOfGoods: Number(d.totalCostOfGoods) || 0,
          grossProfit: Number(d.grossProfit) || 0,
          totalExpenses: Number(d.totalExpenses) || 0,
          netProfit: Number(d.netProfit) || 0,
        });
      } else {
        failed.push('Profit & Loss Live');
      }

      if (allPlRes.status === 'fulfilled') {
        const rows = allPlRes.value.data?.data;
        setProfitLossList(Array.isArray(rows) ? rows : []);
      }

      if (failed.length > 0) {
        setError(`Qaar ka mid ah API-yada lama soo akhrin: ${failed.join(', ')}`);
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta reports-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllReportsData();
  }, [fetchAllReportsData]);

  const reportData = useMemo(() => {
    const totalInQty = stockInList.reduce(
      (s, r) => s + (Number(r.quantity) || 0),
      0
    );
    const totalOutQty = stockOutList.reduce(
      (s, r) => s + (Number(r.quantity) || 0),
      0
    );

    const totalSales = stockOutList.reduce(
      (s, r) =>
        s +
        Number(
          r.totalAmount ??
            (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0)
        ),
      0
    );

    const totalExpenses = expensesList.reduce(
      (s, r) => s + (Number(r.amount) || 0),
      0
    );

    // Net Profit = Total Sales - Total Expenses
    const netProfit = totalSales - totalExpenses;

    const totalDue = customersList.reduce(
      (s, r) => s + (parseFloat(r.totalDue) || 0),
      0
    );

    return {
      sales: {
        id: 'sales',
        title: 'Sales Report',
        icon: TrendingUp,
        iconBg: 'bg-[#e8f8ee] text-[#16a34a] border-[#cdeed9]',
        summary: `${stockOutList.length} sales · $${totalSales.toFixed(2)}`,
        headers: ['Date', 'Customer', 'Quantity', 'Unit Price', 'Total'],
        rows: stockOutList.map((r) => {
          const qty = Number(r.quantity) || 0;
          const unitPrice = Number(r.unitPrice) || 0;
          const total = Number(r.totalAmount ?? qty * unitPrice) || 0;
          return [
            formatDate(r),
            r.customerName || r.customer || r.customerId || 'Walk-in',
            qty,
            `$${unitPrice.toFixed(2)}`,
            `$${total.toFixed(2)}`,
          ];
        }),
      },
      stock: {
        id: 'stock',
        title: 'Stock Report',
        icon: Box,
        iconBg: 'bg-[#eaf3ff] text-[#2563eb] border-[#d2e5ff]',
        summary: `In: ${totalInQty} · Out: ${totalOutQty} · Available: ${Math.max(
          totalInQty - totalOutQty,
          0
        )}`,
        headers: ['Date', 'Supplier', 'Quantity', 'Unit Price', 'Total'],
        rows: stockInList.map((r) => {
          const qty = Number(r.quantity) || 0;
          const unitPrice = Number(r.unitPrice) || 0;
          const total =
            Number(r.totalCost ?? r.totalAmount ?? qty * unitPrice) || 0;
          return [
            formatDate(r),
            r.supplierName || r.supplier || r.supplierId || '-',
            qty,
            `$${unitPrice.toFixed(2)}`,
            `$${total.toFixed(2)}`,
          ];
        }),
      },
      profit: {
        id: 'profit',
        title: 'Profit Report',
        icon: BarChart3,
        iconBg: 'bg-[#f3ecff] text-[#7c3aed] border-[#e3d5ff]',
        summary: `Net Profit: ${netProfit < 0 ? '-' : ''}$${Math.abs(
          netProfit
        ).toFixed(2)}`,
        headers: ['Metric', 'Value'],
        rows: [
          ['Total Revenue (Stock Out)', `$${totalSales.toFixed(2)}`],
          [
            'Total Cost of Goods (Stock In)',
            `$${Number(liveProfitLoss.totalCostOfGoods || 0).toFixed(2)}`,
          ],
          [
            'Gross Profit',
            `$${Number(liveProfitLoss.grossProfit || 0).toFixed(2)}`,
          ],
          ['Total Expenses', `$${totalExpenses.toFixed(2)}`],
          [
            'Net Profit',
            `${netProfit < 0 ? '-' : ''}$${Math.abs(netProfit).toFixed(2)}`,
          ],
          ...(profitLossList.length > 0
            ? [['Saved Periods Count', String(profitLossList.length)]]
            : []),
        ],
      },
      expenses: {
        id: 'expenses',
        title: 'Expense Report',
        icon: Receipt,
        iconBg: 'bg-[#eef2ff] text-[#4f46e5] border-[#dbe3ff]',
        summary: `${expensesList.length} items · $${totalExpenses.toFixed(2)}`,
        headers: ['Date', 'Title', 'Category', 'Status', 'Amount'],
        rows: expensesList.map((r) => [
          formatDate(r),
          r.title || '-',
          r.category || '-',
          r.status || 'Paid',
          `$${Number(r.amount || 0).toFixed(2)}`,
        ]),
      },
      customers: {
        id: 'customers',
        title: 'Customer Report',
        icon: UserCheck,
        iconBg: 'bg-[#e6f7f5] text-[#0d9488] border-[#c4ece7]',
        summary: `${customersList.length} customers · Due: $${totalDue.toFixed(2)}`,
        headers: ['Full Name', 'Phone', 'Email', 'Address', 'Status'],
        rows: customersList.map((r) => [
          r.fullname || r.name || '-',
          r.phone || '-',
          r.email || '-',
          r.address || '-',
          r.status || 'Active',
        ]),
      },
    };
  }, [
    stockInList,
    stockOutList,
    expensesList,
    customersList,
    liveProfitLoss,
    profitLossList,
  ]);

  const reportItems = [
    reportData.sales,
    reportData.stock,
    reportData.profit,
    reportData.expenses,
    reportData.customers,
  ];

  const activeReport = activeReportId ? reportData[activeReportId] : null;

  const downloadCSV = (reportKey = 'all') => {
    const selected =
      reportKey === 'all' ? reportItems : [reportData[reportKey]].filter(Boolean);

    const lines = [];
    selected.forEach((rep) => {
      lines.push(`"${rep.title}"`);
      lines.push(rep.headers.map((h) => `"${h}"`).join(','));
      if (rep.rows.length === 0) {
        lines.push('"No records"');
      } else {
        rep.rows.forEach((row) => {
          lines.push(
            row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
          );
        });
      }
      lines.push('');
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `freshstock-${reportKey}-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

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
                Reports
              </h2>
              <p className="text-xs sm:text-sm text-gray-500">
                View and download live reports from database
              </p>
            </div>
          </div>

          {/* Refresh + Download Report Dropdown */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={fetchAllReportsData}
              disabled={loading}
              className="inline-flex items-center gap-2 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 bg-[#d9f5e4] hover:bg-[#c5efd6] text-[#0c5c32] border border-[#b6e6ca] font-semibold text-sm px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Report</span>
                <ChevronDown className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-gray-200 shadow-lg py-1.5 z-30 text-sm">
                  <button
                    type="button"
                    onClick={() => downloadCSV('all')}
                    className="w-full text-left px-4 py-2.5 hover:bg-gray-50 font-semibold text-gray-900 cursor-pointer"
                  >
                    All Reports (CSV)
                  </button>
                  {reportItems.map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => downloadCSV(rep.id)}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-gray-700 cursor-pointer"
                    >
                      {rep.title} (CSV)
                    </button>
                  ))}
                  <div className="border-t border-gray-100 my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      window.print();
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-gray-50 text-gray-700 flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-gray-500" />
                    <span>Print Page</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 font-medium">
            {error}
          </div>
        )}

        {/* Visual + Report List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* Left Chart Document Visual */}
          <div className="lg:col-span-4">
            <div className="h-full min-h-[280px] rounded-2xl bg-[#f3f8fc] border border-[#dce9f5] p-4 flex items-center justify-center">
              <div className="relative w-36 h-48 rounded-2xl bg-gradient-to-br from-[#60a5fa] to-[#2563eb] shadow-lg flex flex-col justify-between p-4 text-white">
                <div className="space-y-2 pt-1.5">
                  <div className="h-2.5 w-16 rounded-full bg-white/80" />
                  <div className="h-2.5 w-24 rounded-full bg-white/60" />
                </div>

                <div className="bg-white/95 rounded-xl p-3 shadow-inner flex items-end justify-between gap-2 h-20">
                  <div className="w-1/3 h-6 rounded-t-md bg-[#22c55e]" />
                  <div className="w-1/3 h-11 rounded-t-md bg-[#16a34a]" />
                  <div className="w-1/3 h-16 rounded-t-md bg-[#15803d]" />
                </div>

                <div className="absolute -bottom-2.5 -right-2.5 w-10 h-10 rounded-full bg-[#16a34a] border-4 border-white flex items-center justify-center shadow-md">
                  <BarChart2 className="w-4 h-4 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Reports List */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm divide-y divide-gray-100 overflow-hidden">
              {reportItems.map((rep) => {
                const Icon = rep.icon;
                return (
                  <button
                    key={rep.id}
                    type="button"
                    onClick={() => setActiveReportId(rep.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#f7fbf8] transition text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${rep.iconBg}`}
                      >
                        <Icon className="w-5 h-5" strokeWidth={2.2} />
                      </div>
                      <div>
                        <p className="text-base font-bold text-[#072916]">
                          {rep.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          {loading ? 'Soo raraya...' : rep.summary}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-semibold text-[#0b7a3e] bg-[#e6f9ed] px-3 py-1.5 rounded-lg shrink-0">
                      View
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Report Preview Modal */}
      {activeReport && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 w-full max-w-2xl overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-[#072916] text-base">
                  {activeReport.title}
                </h3>
                <p className="text-xs text-gray-500">{activeReport.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadCSV(activeReport.id)}
                  className="inline-flex items-center gap-1.5 bg-[#0b7a3e] hover:bg-[#096232] text-white text-xs font-semibold px-3.5 py-2 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReportId(null)}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 max-h-96 overflow-auto">
              {loading ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  Soo raraya xogta report-ka...
                </p>
              ) : activeReport.rows.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  Weli xog lagama helin report-kan.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-700 font-bold">
                      {activeReport.headers.map((h) => (
                        <th key={h} className="py-2.5 px-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeReport.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-gray-100">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="py-2.5 px-3 text-gray-800">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
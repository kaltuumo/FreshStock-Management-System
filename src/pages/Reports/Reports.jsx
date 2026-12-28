import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import Topbar from '../../components/Topbar';
import { returnsApi } from '../../api/returnsApi';
import { stockAdjustmentsApi } from '../../api/stockAdjustmentsApi';
import { getAllUsers } from '../../api/usersApi';
import { getAllCategories } from '../../api/categoriesApi';
import {
  ShoppingCart,
  Package,
  Wallet,
  TrendingUp,
  RotateCcw,
  Users,
  SlidersHorizontal,
  Tags,
  Download,
  ChevronDown,
  RefreshCw,
  X,
  Printer,
  ArrowRight,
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

const fmtMoney = (v) => {
  const num = toSafeNumber(v, 0);
  const sign = num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

function formatDate(item) {
  return (
    item?.createdDate ||
    item?.date ||
    (item?.createdAt ? String(item.createdAt).slice(0, 10) : '-')
  );
}

function normalizeStatus(row) {
  return String(row?.status ?? row?.returnStatus ?? row?.approvalStatus ?? '')
    .trim()
    .toLowerCase();
}

function extractArray(payload, keys = []) {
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
}

function resolveSaleMetrics(row) {
  const qty = Math.max(0, toSafeNumber(row?.quantity, 0));
  const unitPrice = Math.max(0, toSafeNumber(row?.unitPrice, 0));
  const fallbackTotal = qty * unitPrice;

  const required = Math.max(
    0,
    toSafeNumber(row?.required ?? row?.amount ?? row?.totalAmount ?? fallbackTotal, 0)
  );
  const rawStatus = row?.status || row?.paymentStatus || 'Paid';
  const rawPaid =
    row?.amountPaid ?? row?.paid ?? row?.paidAmount ?? row?.amount_paid;

  let paid = 0;
  if (rawPaid !== undefined && rawPaid !== null && rawPaid !== '') {
    paid = Math.max(0, Math.min(required, toSafeNumber(rawPaid, 0)));
  } else if (rawStatus === 'Paid') {
    paid = required;
  } else if (rawStatus === 'Pending' || rawStatus === 'Cancelled') {
    paid = 0;
  }

  const remaining =
    row?.remaining !== undefined && row?.remaining !== null && row?.remaining !== ''
      ? Math.max(0, toSafeNumber(row.remaining, 0))
      : Math.max(0, Number((required - paid).toFixed(2)));

  let status = rawStatus;
  if (rawStatus !== 'Cancelled' && required > 0) {
    if (paid >= required) status = 'Paid';
    else if (paid > 0) status = 'Partial';
    else status = 'Pending';
  }

  return { qty, unitPrice, required, paid, remaining, status };
}

function getReturnAmount(row) {
  return toSafeNumber(
    row?.refundAmount ??
      row?.returnAmount ??
      row?.amount ??
      row?.totalAmount ??
      0,
    0
  );
}

export default function Reports() {
  const [activeTab, setActiveTab] = useState('reports');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeReportId, setActiveReportId] = useState(null);
  const [printMode, setPrintMode] = useState('overview'); // 'overview' | 'modal'

  const [salesList, setSalesList] = useState([]);
  const [cancelledSalesFromApi, setCancelledSalesFromApi] = useState(0);
  const [stockInList, setStockInList] = useState([]);
  const [stockOutList, setStockOutList] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [customersList, setCustomersList] = useState([]);
  const [returnsList, setReturnsList] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [adjustmentsList, setAdjustmentsList] = useState([]);
  const [categoriesList, setCategoriesList] = useState([]);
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
        salesRes,
        stockInRes,
        stockOutRes,
        expensesRes,
        customersRes,
        returnsRes,
        usersRes,
        adjustmentsRes,
        categoriesRes,
        livePlRes,
        allPlRes,
      ] = await Promise.allSettled([
        apiClient.get('/sales/all-sales'),
        apiClient.get('/stockin/all-stockin'),
        apiClient.get('/stockout/all-stockout'),
        apiClient.get('/expenses/all-expenses'),
        apiClient.get('/customers/all-customers'),
        returnsApi.getAllReturns(),
        getAllUsers(),
        stockAdjustmentsApi.getAllAdjustments(),
        getAllCategories(),
        apiClient.get('/profitloss/calculate-live'),
        apiClient.get('/profitloss/all-profitloss'),
      ]);

      const failed = [];

      if (salesRes.status === 'fulfilled') {
        const rawSales = extractArray(salesRes.value.data, ['sales']);
        const validSales = rawSales.filter(
          (r) => normalizeStatus(r) !== 'cancelled'
        );
        const cancelledTotal = rawSales
          .filter((r) => normalizeStatus(r) === 'cancelled')
          .reduce((s, r) => s + resolveSaleMetrics(r).required, 0);
        setSalesList(validSales);
        setCancelledSalesFromApi(cancelledTotal);
      } else {
        failed.push('Sales');
      }

      if (stockInRes.status === 'fulfilled') {
        setStockInList(extractArray(stockInRes.value.data, ['stockIns']));
      } else {
        failed.push('Stock In');
      }

      if (stockOutRes.status === 'fulfilled') {
        setStockOutList(extractArray(stockOutRes.value.data, ['stockOuts']));
      } else {
        failed.push('Stock Out');
      }

      if (expensesRes.status === 'fulfilled') {
        setExpensesList(
          extractArray(expensesRes.value.data, ['expenses']).filter(
            (r) => normalizeStatus(r) !== 'cancelled'
          )
        );
      } else {
        failed.push('Expenses');
      }

      if (customersRes.status === 'fulfilled') {
        setCustomersList(extractArray(customersRes.value.data, ['customers']));
      } else {
        failed.push('Customers');
      }

      if (returnsRes.status === 'fulfilled') {
        setReturnsList(extractArray(returnsRes.value, ['returns']));
      } else {
        failed.push('Returns');
      }

      if (usersRes.status === 'fulfilled') {
        setUsersList(extractArray(usersRes.value, ['users']));
      } else {
        failed.push('Users');
      }

      if (adjustmentsRes.status === 'fulfilled') {
        setAdjustmentsList(
          extractArray(adjustmentsRes.value, ['adjustments', 'stockAdjustments'])
        );
      } else {
        failed.push('Stock Adjustments');
      }

      if (categoriesRes.status === 'fulfilled') {
        setCategoriesList(extractArray(categoriesRes.value, ['categories']));
      } else {
        failed.push('Categories');
      }

      if (livePlRes.status === 'fulfilled') {
        const d = livePlRes.value.data?.data || {};
        setLiveProfitLoss({
          totalRevenue: toSafeNumber(d.totalRevenue, 0),
          totalCostOfGoods: toSafeNumber(d.totalCostOfGoods, 0),
          grossProfit: toSafeNumber(d.grossProfit, 0),
          totalExpenses: toSafeNumber(d.totalExpenses, 0),
          netProfit: toSafeNumber(d.netProfit, 0),
        });
      } else {
        failed.push('Profit & Loss Live');
      }

      if (allPlRes.status === 'fulfilled') {
        setProfitLossList(extractArray(allPlRes.value.data, ['profitLoss']));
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

  const triggerPrint = (mode = 'overview') => {
    setPrintMode(mode);
    setMenuOpen(false);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const reportData = useMemo(() => {
    const validStockOutList = stockOutList.filter(
      (r) => normalizeStatus(r) !== 'cancelled'
    );

    const totalInQty = stockInList.reduce(
      (s, r) => s + toSafeNumber(r.quantity, 0),
      0
    );
    const totalOutQty = validStockOutList.reduce(
      (s, r) => s + toSafeNumber(r.quantity, 0),
      0
    );

    const computedStockInCost = stockInList.reduce(
      (s, r) =>
        s +
        toSafeNumber(
          r.totalCost ??
            r.totalAmount ??
            toSafeNumber(r.quantity, 0) * toSafeNumber(r.unitPrice, 0),
          0
        ),
      0
    );

    const salesTotals = salesList.reduce(
      (acc, r) => {
        const m = resolveSaleMetrics(r);
        acc.qty += m.qty;
        acc.required += m.required;
        acc.paid += m.paid;
        acc.remaining += m.remaining;
        return acc;
      },
      { qty: 0, required: 0, paid: 0, remaining: 0 }
    );

    const totalExpenses = expensesList.reduce(
      (s, r) => s + toSafeNumber(r.amount, 0),
      0
    );

    const cancelledReturnsAmount = returnsList
      .filter((r) => normalizeStatus(r) === 'cancelled')
      .reduce((s, r) => s + getReturnAmount(r), 0);

    const cancelledAmount = Math.max(
      cancelledSalesFromApi,
      cancelledReturnsAmount
    );

    const grossSales =
      salesList.length > 0
        ? salesTotals.required
        : toSafeNumber(liveProfitLoss.totalRevenue, 0);

    // Net Sales = Gross Sales - Cancelled Amount (e.g. 16 - 4 = 12)
    const netSales = Math.max(0, grossSales - cancelledAmount);

    const effectiveCogs =
      toSafeNumber(liveProfitLoss.totalCostOfGoods, 0) > 0
        ? toSafeNumber(liveProfitLoss.totalCostOfGoods, 0)
        : computedStockInCost;

    const effectiveExpenses =
      expensesList.length > 0
        ? totalExpenses
        : toSafeNumber(liveProfitLoss.totalExpenses, 0);

    const grossProfit = netSales - effectiveCogs;

    // Net Profit = Net Sales - Total Expenses
    const netProfit = netSales - effectiveExpenses;

    const totalDue = customersList.reduce(
      (s, r) => s + toSafeNumber(r.totalDue, 0),
      0
    );

    const approvedReturnsQty = returnsList
      .filter((r) => normalizeStatus(r) === 'approved')
      .reduce((s, r) => s + toSafeNumber(r.qty ?? r.quantity, 0), 0);

    const totalReturnsQty = returnsList.reduce(
      (s, r) => s + toSafeNumber(r.qty ?? r.quantity, 0),
      0
    );

    const availableStockQty = Math.max(
      0,
      totalInQty - totalOutQty - salesTotals.qty - approvedReturnsQty
    );

    const totalAdjustQty = adjustmentsList.reduce(
      (s, r) => s + toSafeNumber(r.qty ?? r.quantity ?? r.adjustmentQty, 0),
      0
    );

    const totalCategoryItems = categoriesList.reduce(
      (s, r) => s + toSafeNumber(r.items ?? r.itemCount, 0),
      0
    );

    return {
      sales: {
        id: 'sales',
        title: 'Sales Report',
        description:
          'View gross sales, cancelled amount, net sales, paid, and remaining.',
        icon: ShoppingCart,
        iconBox: 'bg-[#2563eb] text-white shadow-sm',
        summary: `Gross ${fmtMoney(grossSales)} · Cancel -${fmtMoney(
          cancelledAmount
        )} · Net ${fmtMoney(netSales)}`,
        stats: [
          { label: 'Gross Sales', value: fmtMoney(grossSales) },
          { label: 'Cancelled', value: `-${fmtMoney(cancelledAmount)}` },
          { label: 'Net Sales', value: fmtMoney(netSales) },
          { label: 'Paid', value: fmtMoney(salesTotals.paid) },
          { label: 'Remaining', value: fmtMoney(salesTotals.remaining) },
        ],
        headers: [
          'Date',
          'Invoice',
          'Customer',
          'Qty',
          'Required',
          'Paid',
          'Remaining',
          'Status',
        ],
        rows: salesList.map((r) => {
          const m = resolveSaleMetrics(r);
          return [
            formatDate(r),
            r.invoice || '-',
            r.customer || r.customerName || 'Walk-in',
            m.qty,
            fmtMoney(m.required),
            fmtMoney(m.paid),
            fmtMoney(m.remaining),
            m.status,
          ];
        }),
      },
      stock: {
        id: 'stock',
        title: 'Stock Report',
        description:
          'Stock in, stock out, sales qty, approved returns, and available stock.',
        icon: Package,
        iconBox: 'bg-[#16a34a] text-white shadow-sm',
        summary: `In: ${totalInQty} · Out: ${totalOutQty} · Sales Qty: ${salesTotals.qty} · Approved Returns: ${approvedReturnsQty} · Available: ${availableStockQty}`,
        stats: [
          { label: 'Stock In Qty', value: totalInQty.toLocaleString() },
          { label: 'Stock Out Qty', value: totalOutQty.toLocaleString() },
          { label: 'Total Sales Qty', value: salesTotals.qty.toLocaleString() },
          {
            label: 'Approved Returns',
            value: `-${approvedReturnsQty.toLocaleString()}`,
          },
          {
            label: 'Available Stock',
            value: availableStockQty.toLocaleString(),
          },
        ],
        headers: [
          'Date',
          'Supplier',
          'Quantity',
          'Unit Price',
          'Total',
          'Stock Out (Ref)',
          'Sales Qty (Ref)',
          'Approved Returns (Ref)',
        ],
        rows: stockInList.map((r) => {
          const qty = toSafeNumber(r.quantity, 0);
          const unitPrice = toSafeNumber(r.unitPrice, 0);
          const total = toSafeNumber(
            r.totalCost ?? r.totalAmount ?? qty * unitPrice,
            0
          );
          return [
            formatDate(r),
            r.supplierName || r.supplier || r.supplierId || '-',
            qty,
            fmtMoney(unitPrice),
            fmtMoney(total),
            totalOutQty,
            salesTotals.qty,
            `-${approvedReturnsQty}`,
          ];
        }),
      },
      expenses: {
        id: 'expenses',
        title: 'Expenses Report',
        description: 'All business expenses.',
        icon: Wallet,
        iconBox: 'bg-[#f59e0b] text-white shadow-sm',
        summary: `${expensesList.length} items · ${fmtMoney(effectiveExpenses)}`,
        headers: ['Date', 'Title', 'Category', 'Status', 'Amount'],
        rows: expensesList.map((r) => [
          formatDate(r),
          r.title || '-',
          r.category || '-',
          r.status || 'Paid',
          fmtMoney(r.amount),
        ]),
      },
      profit: {
        id: 'profit',
        title: 'Profit & Loss Report',
        description: 'Net sales, expenses, and net profit (Net Sales − Expenses).',
        icon: TrendingUp,
        iconBox: 'bg-[#7c3aed] text-white shadow-sm',
        summary: `Net Sales: ${fmtMoney(netSales)} · Expenses: ${fmtMoney(
          effectiveExpenses
        )} · Net Profit: ${fmtMoney(netProfit)}`,
        stats: [
          { label: 'Net Sales', value: fmtMoney(netSales) },
          { label: 'Total Expenses', value: fmtMoney(effectiveExpenses) },
          { label: 'Net Profit', value: fmtMoney(netProfit) },
        ],
        headers: ['Metric', 'Value'],
        rows: [
          ['Gross Sales (Before Cancelled)', fmtMoney(grossSales)],
          ['Cancelled Deduction', `-${fmtMoney(cancelledAmount)}`],
          ['Net Sales (Revenue)', fmtMoney(netSales)],
          ['Sales Amount Paid (Cash Collected)', fmtMoney(salesTotals.paid)],
          ['Sales Remaining Balance', fmtMoney(salesTotals.remaining)],
          ['Total Cost of Goods (Stock In)', fmtMoney(effectiveCogs)],
          ['Gross Profit (Net Sales - COGS)', fmtMoney(grossProfit)],
          ['Total Expenses', fmtMoney(effectiveExpenses)],
          ['Net Profit (Net Sales - Expenses)', fmtMoney(netProfit)],
          ...(profitLossList.length > 0
            ? [['Saved Periods Count', String(profitLossList.length)]]
            : []),
        ],
      },
      returns: {
        id: 'returns',
        title: 'Returns Report',
        description: 'Customer and supplier returned items.',
        icon: RotateCcw,
        iconBox: 'bg-[#e11d48] text-white shadow-sm',
        summary: `${returnsList.length} returns · Approved: ${approvedReturnsQty} · All Qty: ${totalReturnsQty}`,
        headers: ['Date', 'Return No.', 'Type', 'Product', 'Qty', 'Status'],
        rows: returnsList.map((r) => [
          formatDate(r),
          r.returnNo || '-',
          r.type || '-',
          r.product || '-',
          r.qty ?? r.quantity ?? 0,
          r.status || 'Pending',
        ]),
      },
      users: {
        id: 'users',
        title: 'Users Report',
        description: 'System users, roles and account status.',
        icon: Users,
        iconBox: 'bg-[#0284c7] text-white shadow-sm',
        summary: `${usersList.length} users`,
        headers: ['Name', 'Email', 'Phone', 'Role', 'Status'],
        rows: usersList.map((r) => [
          r.fullName || r.fullname || r.name || '-',
          r.email || '-',
          r.phone || '-',
          r.role || 'User',
          r.status || 'Active',
        ]),
      },
      adjustments: {
        id: 'adjustments',
        title: 'Stock Adjustments Report',
        description: 'Manual stock additions, deductions and reasons.',
        icon: SlidersHorizontal,
        iconBox: 'bg-[#4f46e5] text-white shadow-sm',
        summary: `${adjustmentsList.length} adjustments · Qty: ${totalAdjustQty}`,
        headers: ['Date', 'Type', 'Product', 'Qty', 'Reason'],
        rows: adjustmentsList.map((r) => [
          formatDate(r),
          r.type || r.adjustmentType || '-',
          r.product || r.itemName || r.items || '-',
          r.qty ?? r.quantity ?? r.adjustmentQty ?? 0,
          r.reason || r.note || '-',
        ]),
      },
      categories: {
        id: 'categories',
        title: 'Categories Report',
        description: 'Product categories and item counts.',
        icon: Tags,
        iconBox: 'bg-[#059669] text-white shadow-sm',
        summary: `${categoriesList.length} categories · ${totalCategoryItems} items`,
        headers: ['Name', 'Items', 'Status', 'Created Date'],
        rows: categoriesList.map((r) => [
          r.name || '-',
          r.items ?? r.itemCount ?? 0,
          r.status || 'Active',
          formatDate(r),
        ]),
      },
      customers: {
        id: 'customers',
        title: 'Customer Report',
        description: 'Customer balances and contact details.',
        icon: Package,
        iconBox: 'bg-[#0d9488] text-white shadow-sm',
        summary: `${customersList.length} customers · Due: ${fmtMoney(totalDue)}`,
        headers: ['Full Name', 'Phone', 'Email', 'Address', 'Status'],
        rows: customersList.map((r) => [
          r.fullName || r.fullname || r.name || '-',
          r.phone || '-',
          r.email || '-',
          r.address || '-',
          r.status || 'Active',
        ]),
      },
    };
  }, [
    salesList,
    cancelledSalesFromApi,
    stockInList,
    stockOutList,
    expensesList,
    customersList,
    returnsList,
    usersList,
    adjustmentsList,
    categoriesList,
    liveProfitLoss,
    profitLossList,
  ]);

  const cardReports = [
    reportData.sales,
    reportData.stock,
    reportData.expenses,
    reportData.profit,
    reportData.returns,
    reportData.users,
    reportData.adjustments,
    reportData.categories,
  ];

  const allReports = [
    reportData.sales,
    reportData.stock,
    reportData.expenses,
    reportData.profit,
    reportData.returns,
    reportData.users,
    reportData.adjustments,
    reportData.categories,
    reportData.customers,
  ];

  const activeReport = activeReportId ? reportData[activeReportId] : null;

  const downloadCSV = (reportKey = 'all') => {
    const selected =
      reportKey === 'all' ? allReports : [reportData[reportKey]].filter(Boolean);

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

    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `freshstock-${reportKey}-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

  return (
    <div
      className={`min-h-screen flex items-stretch bg-[#f4f7f5] relative ${
        activeReport && printMode === 'modal' ? 'print-modal-active' : ''
      }`}
    >
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          .print-main {
            background: #ffffff !important;
            padding: 0 !important;
            overflow: visible !important;
          }
          .print-modal-active .print-overview {
            display: none !important;
          }
          .print-modal-overlay {
            position: static !important;
            background: transparent !important;
            padding: 0 !important;
          }
          .print-modal-card {
            box-shadow: none !important;
            border: 1px solid #e5e7eb !important;
            max-width: 100% !important;
            width: 100% !important;
          }
          .print-modal-body {
            max-height: none !important;
            overflow: visible !important;
          }
        }
      `}</style>

      <div className="no-print flex shrink-0">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
      </div>

      <div className="print-main flex-1 bg-[#f8faf9] p-5 md:p-8 overflow-y-auto">
        <div className="no-print">
          <Topbar setSidebarOpen={setSidebarOpen} />
        </div>

        <div className="print-overview">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
            <div>
              <h2 className="text-3xl font-extrabold text-[#0f172a] tracking-tight leading-tight">
                Reports
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Generate and view business reports.
              </p>
              <p className="hidden print:block text-xs text-gray-500 mt-1">
                Printed on: {new Date().toLocaleString()}
              </p>
            </div>

            <div className="no-print flex items-center gap-2.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={fetchAllReportsData}
                disabled={loading}
                className="inline-flex items-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm px-3.5 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                />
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
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-gray-200 shadow-lg py-1.5 z-30 text-sm">
                    <button
                      type="button"
                      onClick={() => downloadCSV('all')}
                      className="w-full text-left px-4 py-2.5 hover:bg-gray-50 font-semibold text-gray-900 cursor-pointer"
                    >
                      All Reports (CSV)
                    </button>
                    {allReports.map((rep) => (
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
                      onClick={() => triggerPrint('overview')}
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
            <div className="no-print mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {cardReports.map((rep) => {
              const Icon = rep.icon;
              return (
                <div
                  key={rep.id}
                  onClick={() => {
                    setPrintMode('modal');
                    setActiveReportId(rep.id);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setPrintMode('modal');
                      setActiveReportId(rep.id);
                    }
                  }}
                  className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-7 flex flex-col items-center text-center justify-between min-h-[260px] cursor-pointer group"
                >
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-5 ${rep.iconBox}`}
                  >
                    <Icon className="w-8 h-8" strokeWidth={2.2} />
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-[#0f172a] mb-2">
                      {rep.title}
                    </h3>
                    <p className="text-sm text-gray-500 leading-relaxed max-w-[210px] mx-auto">
                      {rep.description}
                    </p>
                    <p className="text-xs font-medium text-gray-400 mt-2">
                      {loading ? 'Soo raraya...' : rep.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPrintMode('modal');
                      setActiveReportId(rep.id);
                    }}
                    className="no-print mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[#16a34a] group-hover:text-[#15803d] cursor-pointer"
                  >
                    <span>View Report</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {activeReport && (
        <div className="print-modal-overlay fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="print-modal-card bg-white rounded-2xl border border-gray-200 w-full max-w-5xl overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-[#072916] text-base">
                  {activeReport.title}
                </h3>
                <p className="text-xs text-gray-500">{activeReport.summary}</p>
              </div>
              <div className="no-print flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => triggerPrint('modal')}
                  className="inline-flex items-center gap-1.5 border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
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
                  onClick={() => {
                    setActiveReportId(null);
                    setPrintMode('overview');
                  }}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="print-modal-body p-5 max-h-[28rem] overflow-auto">
              {Array.isArray(activeReport.stats) &&
                activeReport.stats.length > 0 && (
                  <div
                    className={`grid grid-cols-2 ${
                      activeReport.stats.length === 3
                        ? 'sm:grid-cols-3'
                        : 'sm:grid-cols-5'
                    } gap-3 mb-4`}
                  >
                    {activeReport.stats.map((st) => (
                      <div
                        key={st.label}
                        className="rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5"
                      >
                        <p className="text-[11px] font-semibold text-gray-500">
                          {st.label}
                        </p>
                        <p className="text-base font-extrabold text-[#072916] mt-0.5">
                          {st.value}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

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
                        <th key={h} className="py-2.5 px-3 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {activeReport.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-gray-100">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="py-2.5 px-3 text-gray-700 whitespace-nowrap"
                          >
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
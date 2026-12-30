import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { getAllExpenses } from '../../api/expensesApi';
import { getStockIn } from '../../api/StockInApi';
import stockOutApi from '../../api/stockOutApi';
import { getSales } from '../../api/salesApi';
import { returnsApi } from '../../api/returnsApi';

const toSafeNumber = (val, fallback = 0) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]/g, '').trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : fallback;
  }
  return fallback;
};

const formatCurrency = (val) => {
  const num = toSafeNumber(val, 0);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const hasDecimals = Math.abs(abs % 1) > 0;
  return `${sign}$${abs.toLocaleString(undefined, {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatNumber = (val) => toSafeNumber(val, 0).toLocaleString();

const normalizeStatus = (row) =>
  String(row?.status ?? row?.returnStatus ?? row?.approvalStatus ?? '')
    .trim()
    .toLowerCase();

const extractList = (payload, extraKeys = []) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];

  const keys = [
    'data',
    'result',
    'sales',
    'history',
    'expenses',
    'stockIns',
    'stockOuts',
    'stockout',
    'returns',
    'items',
    ...extraKeys,
  ];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
    if (Array.isArray(payload?.data?.[key])) return payload.data[key];
  }
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  return [];
};

const getQuantity = (item) => {
  if (!item || typeof item !== 'object') return 0;
  const direct =
    item.quantity ??
    item.qty ??
    item.totalQty ??
    item.totalQuantity ??
    item.soldQty ??
    item.soldQuantity ??
    item.unitsSold ??
    item.count;

  if (direct !== undefined && direct !== null && direct !== '') {
    return toSafeNumber(direct, 0);
  }
  return 0;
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

const getSaleAmount = (sale) => {
  const direct =
    sale?.amount ??
    sale?.totalAmount ??
    sale?.totalCost ??
    sale?.amountPaid ??
    sale?.total;

  if (direct !== undefined && direct !== null && direct !== '') {
    return toSafeNumber(direct, 0);
  }

  const qty = getQuantity(sale);
  const unitPrice = toSafeNumber(sale?.unitPrice ?? sale?.price ?? 0, 0);
  return qty * unitPrice;
};

export default function ProfitSummary({
  data,
  netProfit,
  salesTotal,
  expensesTotal,
  currentStock,
  refreshKey = 0,
}) {
  const hasExternalSummary =
    Array.isArray(data) &&
    salesTotal !== undefined &&
    expensesTotal !== undefined;

  const [summary, setSummary] = useState({
    sales: 0,
    expenses: 0,
    currentStock: 0,
    totalReturnsQty: 0,
    pendingReturnsQty: 0,
    netProfit: 0,
    loading: !hasExternalSummary,
    errorMsg: '',
  });

  useEffect(() => {
    if (hasExternalSummary) {
      const s = toSafeNumber(salesTotal, 0);
      const e = toSafeNumber(expensesTotal, 0);
      const cs = toSafeNumber(currentStock, 0);
      const np =
        netProfit !== undefined ? toSafeNumber(netProfit, s - e) : s - e;

      setSummary({
        sales: s,
        expenses: e,
        currentStock: cs,
        totalReturnsQty: 0,
        pendingReturnsQty: 0,
        netProfit: np,
        loading: false,
        errorMsg: '',
      });
      return;
    }

    let cancelled = false;

    const loadSummary = async () => {
      setSummary((prev) => ({ ...prev, loading: true, errorMsg: '' }));

      try {
        const [
          salesSettled,
          expensesSettled,
          stockInSettled,
          stockOutListSettled,
          stockOutStatsSettled,
          returnsSettled,
        ] = await Promise.allSettled([
          getSales(),
          getAllExpenses(),
          getStockIn('/all-stockin'),
          stockOutApi.getAll(),
          stockOutApi.getStatistics(),
          returnsApi.getAllReturns(),
        ]);

        if (cancelled) return;

        // 1) Sales
        const salesPayload =
          salesSettled.status === 'fulfilled' ? salesSettled.value : null;
        const salesList = extractList(salesPayload, ['sales', 'items']).filter(
          (sale) => normalizeStatus(sale) !== 'cancelled'
        );

        const computedSales = salesList.reduce(
          (sum, sale) => sum + getSaleAmount(sale),
          0
        );

        const apiStats = salesPayload?.stats || {};
        const fallbackSales =
          apiStats.netSales !== undefined
            ? toSafeNumber(apiStats.netSales, computedSales)
            : apiStats.totalSales !== undefined
              ? toSafeNumber(apiStats.totalSales, computedSales)
              : computedSales;

        const sales =
          salesTotal !== undefined
            ? toSafeNumber(salesTotal, fallbackSales)
            : fallbackSales;

        // 2) Expenses
        const expensesList =
          expensesSettled.status === 'fulfilled'
            ? extractList(expensesSettled.value, ['expenses']).filter(
                (item) => normalizeStatus(item) !== 'cancelled'
              )
            : [];
        const computedExpenses = expensesList.reduce(
          (sum, item) => sum + getExpenseAmount(item),
          0
        );
        const expenses =
          expensesTotal !== undefined
            ? toSafeNumber(expensesTotal, computedExpenses)
            : computedExpenses;

        // 3) Stock In
        const stockInList =
          stockInSettled.status === 'fulfilled'
            ? extractList(stockInSettled.value, ['stockIns'])
            : [];
        const totalStockInQty = stockInList.reduce(
          (sum, item) => sum + getQuantity(item),
          0
        );

        // 4) Stock Out
        const stockOutList =
          stockOutListSettled.status === 'fulfilled'
            ? extractList(stockOutListSettled.value, [
                'stockOuts',
                'stockout',
                'items',
              ]).filter((row) => normalizeStatus(row) !== 'cancelled')
            : [];
        const computedStockOutQty = stockOutList.reduce(
          (sum, row) => sum + getQuantity(row),
          0
        );
        const stockOutApiStats =
          stockOutStatsSettled.status === 'fulfilled'
            ? stockOutStatsSettled.value?.data ||
              stockOutStatsSettled.value ||
              {}
            : {};
        const apiOutQty = toSafeNumber(
          stockOutApiStats.totalQuantity ?? stockOutApiStats.totalStockOut,
          0
        );
        const resolvedStockOutQty =
          stockOutList.length > 0 ? computedStockOutQty : apiOutQty;

        // 5) Sales Qty
        const totalSalesQty = salesList.reduce(
          (sum, sale) => sum + getQuantity(sale),
          0
        );

        // 6) Returns (Approved customer returns kuma jaraan Current Stock)
        const returnsList =
          returnsSettled.status === 'fulfilled'
            ? extractList(returnsSettled.value, ['returns'])
            : [];

        const totalApprovedReturnsQty = returnsList
          .filter((row) => normalizeStatus(row) === 'approved')
          .reduce((sum, row) => sum + getQuantity(row), 0);

        const pendingReturnsQty = returnsList
          .filter((row) => normalizeStatus(row) === 'pending')
          .reduce((sum, row) => sum + getQuantity(row), 0);

        const computedCurrentStock =
          currentStock !== undefined
            ? toSafeNumber(currentStock, 0)
            : Math.max(0, totalStockInQty - resolvedStockOutQty - totalSalesQty);

        const computedNetProfit = sales - expenses;

        const allRejected =
          salesSettled.status === 'rejected' &&
          expensesSettled.status === 'rejected' &&
          stockInSettled.status === 'rejected' &&
          stockOutListSettled.status === 'rejected';

        setSummary({
          sales,
          expenses,
          currentStock: computedCurrentStock,
          totalReturnsQty: totalApprovedReturnsQty,
          pendingReturnsQty,
          netProfit: computedNetProfit,
          loading: false,
          errorMsg: allRejected
            ? 'Xogta Profit Summary lama soo rari karin.'
            : '',
        });
      } catch (err) {
        console.error('Failed to load profit summary:', err);
        if (!cancelled) {
          setSummary((prev) => ({
            ...prev,
            loading: false,
            errorMsg: 'Xogta Profit Summary lama soo rari karin.',
          }));
        }
      }
    };

    loadSummary();
    return () => {
      cancelled = true;
    };
  }, [
    hasExternalSummary,
    salesTotal,
    expensesTotal,
    currentStock,
    netProfit,
    refreshKey,
  ]);

  const numericSales =
    salesTotal !== undefined ? toSafeNumber(salesTotal, 0) : summary.sales;
  const numericExpenses =
    expensesTotal !== undefined ? toSafeNumber(expensesTotal, 0) : summary.expenses;
  const numericNetProfit =
    netProfit !== undefined
      ? toSafeNumber(netProfit, numericSales - numericExpenses)
      : numericSales - numericExpenses;

  const isLoss = numericNetProfit < 0;

  const rawChartData = hasExternalSummary
    ? data
    : [
        { name: 'Sales', value: numericSales, color: '#16a34a' },
        { name: 'Expenses', value: numericExpenses, color: '#4ade80' },
      ];

  const hasChartValues = rawChartData.some(
    (item) => toSafeNumber(item?.value, 0) > 0
  );

  const chartData = hasChartValues
    ? rawChartData
    : [{ name: 'No Data', value: 1, color: '#e5e7eb' }];

  const displayNetProfit = summary.loading
    ? '...'
    : formatCurrency(numericNetProfit);

  const displaySales = summary.loading
    ? '...'
    : formatCurrency(numericSales);

  const displayExpenses = summary.loading
    ? '...'
    : formatCurrency(numericExpenses);

  const displayCurrentStock = summary.loading
    ? '...'
    : currentStock !== undefined
      ? formatNumber(currentStock)
      : formatNumber(summary.currentStock);

  return (
    <div className="rounded-3xl bg-[#f6fcf8] p-5 sm:p-6 shadow-sm border border-emerald-200/80 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-[#f59e0b]" />
          </div>
          <h3 className="font-extrabold text-[#0f172a] text-lg tracking-tight">
            Profit Summary
          </h3>
        </div>
        <span className="text-xs font-semibold px-3.5 py-1.5 rounded-full bg-emerald-50/90 text-[#15803d] border border-emerald-200">
          Current Stock: {displayCurrentStock}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-auto py-1">
        <div className="relative w-48 h-48 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={84}
                paddingAngle={0}
                cornerRadius={0}
                dataKey="value"
                stroke="none"
                isAnimationActive={false}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color || '#16a34a'}
                    stroke="none"
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(val, _name, props) =>
                  props?.payload?.name === 'No Data'
                    ? '$0'
                    : formatCurrency(val)
                }
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-2 text-center">
            <span
              className={`text-2xl font-extrabold leading-tight ${
                isLoss ? 'text-rose-600' : 'text-[#2563eb]'
              }`}
            >
              {displayNetProfit}
            </span>
            <span className="text-xs font-medium text-[#2563eb] mt-0.5">
              Net Profit
            </span>
          </div>
        </div>

        <div className="space-y-3.5 w-full sm:w-auto min-w-[210px] px-2">
          <div className="flex items-center justify-between gap-8 text-sm">
            <span className="flex items-center gap-2.5 text-slate-700 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#16a34a]" />
              Sales
            </span>
            <span className="font-extrabold text-slate-900 tabular-nums">
              {displaySales}
            </span>
          </div>
          <div className="flex items-center justify-between gap-8 text-sm">
            <span className="flex items-center gap-2.5 text-slate-700 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#4ade80]" />
              Expenses
            </span>
            <span className="font-extrabold text-slate-900 tabular-nums">
              {displayExpenses}
            </span>
          </div>
          <div className="flex items-center justify-between gap-8 text-sm pt-3 border-t border-emerald-200/70">
            <span className="flex items-center gap-2.5 text-[#2563eb] font-semibold">
              <span className="w-3 h-3 rounded-full bg-[#2563eb]" />
              Net Profit
            </span>
            <span
              className={`font-extrabold tabular-nums ${
                isLoss ? 'text-rose-600' : 'text-[#2563eb]'
              }`}
            >
              {displayNetProfit}
            </span>
          </div>
          <div className="flex items-center justify-between gap-8 text-sm pt-1">
            <span className="flex items-center gap-2.5 text-slate-700 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#16a34a]" />
              Current Stock
            </span>
            <div className="text-right">
              <span className="font-extrabold text-slate-900 tabular-nums">
                {displayCurrentStock}
              </span>
              {summary.totalReturnsQty > 0 ? (
                <p className="text-[11px] font-semibold text-rose-600">
                  {formatNumber(summary.totalReturnsQty)} approved returns
                </p>
              ) : summary.pendingReturnsQty > 0 ? (
                <p className="text-[11px] font-medium text-amber-600">
                  {formatNumber(summary.pendingReturnsQty)} pending
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {summary.errorMsg && (
        <p className="mt-2 text-xs font-medium text-amber-700">
          {summary.errorMsg}
        </p>
      )}
    </div>
  );
}
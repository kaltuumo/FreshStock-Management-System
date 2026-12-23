import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { getAllExpenses } from '../../api/expensesApi'; // U waafaji magaca faylkaaga
import { getStockIn } from '../../api/StockInApi';
import { getStockOut } from '../../api/stockOutApi';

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
  const hasDecimals = Math.abs(num % 1) > 0;
  return `$${num.toLocaleString(undefined, {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

const formatNumber = (val) => toSafeNumber(val, 0).toLocaleString();

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  if (Array.isArray(payload?.expenses)) return payload.expenses;
  if (Array.isArray(payload?.stockIns)) return payload.stockIns;
  if (Array.isArray(payload?.stockOuts)) return payload.stockOuts;
  return [];
};

const getQuantity = (item) =>
  toSafeNumber(
    item?.qty ?? item?.quantity ?? item?.totalQty ?? item?.count ?? 0,
    0
  );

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

const flattenStockOutRecords = (items) => {
  const rows = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;

    const nested =
      (Array.isArray(item.sales) && item.sales) ||
      (Array.isArray(item.salesHistory) && item.salesHistory) ||
      (Array.isArray(item.history) && item.history) ||
      (Array.isArray(item.records) && item.records) ||
      (Array.isArray(item.items) && item.items) ||
      null;

    if (nested && nested.length > 0) {
      for (const entry of nested) {
        if (!entry || typeof entry !== 'object') continue;
        rows.push({ ...item, ...entry });
      }
    } else {
      rows.push(item);
    }
  }
  return rows;
};

const getSaleAmount = (item) => {
  const direct =
    item?.total ??
    item?.totalAmount ??
    item?.totalPrice ??
    item?.saleTotal ??
    item?.grandTotal ??
    item?.amount ??
    item?.price ??
    item?.subtotal;

  if (direct !== undefined && direct !== null && String(direct).trim() !== '') {
    return toSafeNumber(direct, 0);
  }

  const qty = getQuantity(item);
  const unit = toSafeNumber(
    item?.unit ?? item?.unitPrice ?? item?.rate ?? 0,
    0
  );
  return qty * unit;
};

export default function ProfitSummary({
  data,
  netProfit,
  salesTotal,
  expensesTotal,
  currentStock,
}) {
  const hasExternalSummary =
    Array.isArray(data) &&
    salesTotal !== undefined &&
    expensesTotal !== undefined;

  const [summary, setSummary] = useState({
    sales: 0,
    expenses: 0,
    currentStock: 0,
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
        const [expensesRes, stockInRes, stockOutRes] = await Promise.all([
          getAllExpenses(),
          getStockIn(),
          getStockOut(),
        ]);

        if (cancelled) return;

        const expensesList = extractList(expensesRes);
        const stockInList = extractList(stockInRes);
        const stockOutRows = flattenStockOutRecords(extractList(stockOutRes));

        const expenses = expensesList.reduce(
          (sum, item) => sum + getExpenseAmount(item),
          0
        );
        const sales = stockOutRows.reduce(
          (sum, item) => sum + getSaleAmount(item),
          0
        );

        const totalStockInQty = stockInList.reduce(
          (sum, item) => sum + getQuantity(item),
          0
        );
        const totalStockOutQty = stockOutRows.reduce(
          (sum, item) => sum + getQuantity(item),
          0
        );
        const computedCurrentStock =
          currentStock !== undefined
            ? toSafeNumber(currentStock, 0)
            : totalStockInQty - totalStockOutQty;

        const computedNetProfit = sales - expenses;

        setSummary({
          sales,
          expenses,
          currentStock: computedCurrentStock,
          netProfit: computedNetProfit,
          loading: false,
          errorMsg: '',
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
  }, [hasExternalSummary, salesTotal, expensesTotal, currentStock, netProfit]);

  const chartData = hasExternalSummary
    ? data
    : [
        { name: 'Sales', value: summary.sales, color: '#16a34a' },
        { name: 'Expenses', value: summary.expenses, color: '#4ade80' },
      ];

  const displayNetProfit = summary.loading
    ? '...'
    : netProfit ?? formatCurrency(summary.netProfit);

  const displaySales = summary.loading
    ? '...'
    : salesTotal ?? formatCurrency(summary.sales);

  const displayExpenses = summary.loading
    ? '...'
    : expensesTotal ?? formatCurrency(summary.expenses);

  const displayCurrentStock = summary.loading
    ? '...'
    : currentStock !== undefined
      ? formatNumber(currentStock)
      : formatNumber(summary.currentStock);

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#f59e0b]" />
          <h3 className="font-bold text-gray-900 text-base">Profit Summary</h3>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#e8f2ff] text-[#2563eb]">
          Current Stock: {displayCurrentStock}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around gap-4 my-auto">
        <div className="relative w-44 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={76}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(val) => formatCurrency(val)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xl font-extrabold text-gray-900">
              {displayNetProfit}
            </span>
            <span className="text-[11px] font-medium text-gray-500">
              Net Profit
            </span>
          </div>
        </div>

        <div className="space-y-3 w-full sm:w-auto px-2">
          <div className="flex items-center justify-between gap-8 text-sm">
            <span className="flex items-center gap-2 text-gray-700 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#16a34a]" />
              Sales
            </span>
            <span className="font-bold text-gray-900">{displaySales}</span>
          </div>
          <div className="flex items-center justify-between gap-8 text-sm">
            <span className="flex items-center gap-2 text-gray-700 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#4ade80]" />
              Expenses
            </span>
            <span className="font-bold text-gray-900">{displayExpenses}</span>
          </div>
          <div className="flex items-center justify-between gap-8 text-sm pt-2 border-t border-gray-100">
            <span className="flex items-center gap-2 text-gray-700 font-medium">
              <span className="w-3 h-3 rounded-full bg-[#2563eb]" />
              Current Stock
            </span>
            <span className="font-bold text-gray-900">
              {displayCurrentStock}
            </span>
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
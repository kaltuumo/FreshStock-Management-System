import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getSales } from '../../api/salesApi';
import { getAllExpenses } from '../../api/expensesApi';
import { getStockIn } from '../../api/StockInApi';
import stockOutApi from '../../api/stockOutApi';
import { returnsApi } from '../../api/returnsApi';
import { stockAdjustmentsApi } from '../../api/stockAdjustmentsApi';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Trophy } from 'lucide-react';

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
  if (Array.isArray(payload?.data?.result)) return payload.data.result;
  if (Array.isArray(payload.sales)) return payload.sales;
  if (Array.isArray(payload.stockOuts)) return payload.stockOuts;
  if (Array.isArray(payload.returns)) return payload.returns;
  if (Array.isArray(payload.adjustments)) return payload.adjustments;
  if (Array.isArray(payload.stockAdjustments)) return payload.stockAdjustments;
  return [];
};

const normalizeStatus = (row) =>
  String(row?.status ?? row?.returnStatus ?? row?.approvalStatus ?? '')
    .trim()
    .toLowerCase();

const isCancelledStatus = (row) => {
  const st = normalizeStatus(row);
  return st === 'cancelled' || st === 'canceled';
};

const isStockOutDone = (row) => {
  const status = normalizeStatus(row);
  if (isCancelledStatus(row) || status === 'pending') return false;
  return status === 'done' || status === '';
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

const getReturnAmount = (item) =>
  toSafeNumber(
    item?.refundAmount ??
      item?.returnAmount ??
      item?.amount ??
      item?.totalAmount ??
      0,
    0
  );

const getQty = (item) => {
  if (!item || typeof item !== 'object') return 0;
  const direct =
    item.quantity ??
    item.qty ??
    item.totalQty ??
    item.totalQuantity ??
    item.soldQty ??
    item.soldQuantity ??
    item.unitsSold ??
    item.boxes ??
    item.count;
  return direct !== undefined && direct !== null && direct !== ''
    ? toSafeNumber(direct, 0)
    : 0;
};

const getAdjustmentSignedQty = (item) => {
  if (!item || typeof item !== 'object') return 0;
  const rawQty = toSafeNumber(
    item.qty ?? item.quantity ?? item.adjustmentQty ?? item.amount ?? 0,
    0
  );
  const typeText = String(item.type ?? item.adjustmentType ?? '')
    .trim()
    .toLowerCase();

  if (
    typeText.includes('dec') ||
    typeText.includes('minus') ||
    typeText.includes('sub') ||
    typeText.includes('out') ||
    typeText === '-'
  ) {
    return -Math.abs(rawQty);
  }
  if (
    typeText.includes('inc') ||
    typeText.includes('plus') ||
    typeText.includes('add') ||
    typeText === '+'
  ) {
    return Math.abs(rawQty);
  }
  return rawQty;
};

const formatCurrency = (val) => {
  const num = toSafeNumber(val, 0);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const hasDecimals = Math.abs(abs % 1) > 0;
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
};

export default function ProfitSummaryCard({
  startDate = '',
  endDate = '',
  applyDateFilter = false,
  refreshKey = 0,
}) {
  const [salesList, setSalesList] = useState([]);
  const [expensesList, setExpensesList] = useState([]);
  const [returnsList, setReturnsList] = useState([]);
  const [stockInList, setStockInList] = useState([]);
  const [stockOutList, setStockOutList] = useState([]);
  const [adjustmentsList, setAdjustmentsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [internalRefresh, setInternalRefresh] = useState(0);

  useEffect(() => {
    const handleDataUpdated = () => setInternalRefresh((prev) => prev + 1);
    window.addEventListener('stockin:updated', handleDataUpdated);
    window.addEventListener('returns:updated', handleDataUpdated);
    window.addEventListener('adjustments:updated', handleDataUpdated);
    return () => {
      window.removeEventListener('stockin:updated', handleDataUpdated);
      window.removeEventListener('returns:updated', handleDataUpdated);
      window.removeEventListener('adjustments:updated', handleDataUpdated);
    };
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);

    const [
      salesSettled,
      expensesSettled,
      returnsSettled,
      stockInSettled,
      stockOutSettled,
      adjustmentsSettled,
    ] = await Promise.allSettled([
      getSales(),
      getAllExpenses(),
      returnsApi?.getAllReturns ? returnsApi.getAllReturns() : Promise.resolve([]),
      typeof getStockIn === 'function' ? getStockIn('/all-stockin') : Promise.resolve([]),
      stockOutApi?.getAll
        ? stockOutApi.getAll()
        : stockOutApi?.getAllStockOut
        ? stockOutApi.getAllStockOut()
        : typeof stockOutApi === 'function'
        ? stockOutApi()
        : Promise.resolve([]),
      stockAdjustmentsApi?.getAllAdjustments
        ? stockAdjustmentsApi.getAllAdjustments()
        : Promise.resolve([]),
    ]);

    setSalesList(
      salesSettled.status === 'fulfilled'
        ? extractList(salesSettled.value, ['sales', 'history', 'items']).filter(
            (row) => !isCancelledStatus(row)
          )
        : []
    );

    setExpensesList(
      expensesSettled.status === 'fulfilled'
        ? extractList(expensesSettled.value, ['expenses', 'items']).filter(
            (row) => !isCancelledStatus(row)
          )
        : []
    );

    setReturnsList(
      returnsSettled.status === 'fulfilled'
        ? extractList(returnsSettled.value, ['returns', 'items'])
        : []
    );

    setStockInList(
      stockInSettled.status === 'fulfilled'
        ? extractList(stockInSettled.value, ['stockIns', 'stockIn', 'items'])
        : []
    );

    setStockOutList(
      stockOutSettled.status === 'fulfilled'
        ? extractList(stockOutSettled.value, [
            'stockOuts',
            'stockout',
            'stockOut',
            'items',
          ]).filter((row) => !isCancelledStatus(row))
        : []
    );

    setAdjustmentsList(
      adjustmentsSettled.status === 'fulfilled'
        ? extractList(adjustmentsSettled.value, [
            'adjustments',
            'stockAdjustments',
            'items',
          ]).filter((row) => !isCancelledStatus(row))
        : []
    );

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, refreshKey, internalRefresh]);

  const {
    grossSales,
    cancelledReturnsAmount,
    cancelledReturnsQty,
    netSales,
    totalExpenses,
    netProfit,
    currentStock,
    netAdjustmentQty,
    approvedReturnsCount,
    chartData,
  } = useMemo(() => {
    const inRange = (item) => {
      if (!applyDateFilter) return true;
      const raw =
        item?.createdDate ||
        item?.date ||
        (item?.createdAt ? String(item.createdAt).slice(0, 10) : '');
      const dateStr = String(raw || '').slice(0, 10);
      if (!dateStr) return true;
      if (startDate && dateStr < startDate) return false;
      if (endDate && dateStr > endDate) return false;
      return true;
    };

    const filteredSales = salesList.filter(inRange);
    const filteredExpenses = expensesList.filter(inRange);
    const filteredReturns = returnsList.filter(inRange);

    const gross = filteredSales.reduce((sum, row) => sum + getSaleAmount(row), 0);

    const customerReturns = filteredReturns.filter(
      (row) => String(row?.type || '').trim().toLowerCase() === 'customer'
    );

    const cancelledCustomerReturns = customerReturns.filter(isCancelledStatus);
    const cancelledAmt = cancelledCustomerReturns.reduce(
      (sum, row) => sum + getReturnAmount(row),
      0
    );
    const cancelledQty = cancelledCustomerReturns.reduce(
      (sum, row) => sum + getQty(row),
      0
    );

    const finalNetSales = Math.max(0, gross - cancelledAmt);
    const finalExpenses = filteredExpenses.reduce(
      (sum, row) => sum + getExpenseAmount(row),
      0
    );
    const finalNetProfit = finalNetSales - finalExpenses;

    const approvedReturns = customerReturns.filter((row) =>
      ['approved', 'accepted', 'completed'].includes(normalizeStatus(row))
    );
    const approvedReturnsQty = approvedReturns.reduce(
      (sum, row) => sum + getQty(row),
      0
    );

    // StateCard logic: resolvedSalesQty (ka hor inta aan laga jarin cancelledReturnsQty)
    const resolvedSalesQty = filteredSales.reduce(
      (sum, row) => sum + getQty(row),
      0
    );

    const baseStockIn = stockInList.reduce((sum, row) => sum + getQty(row), 0);
    const adjNet = adjustmentsList.reduce(
      (sum, row) => sum + getAdjustmentSignedQty(row),
      0
    );
    const resolvedStockIn = baseStockIn + adjNet;

    const resolvedStockOutQty = stockOutList
      .filter(isStockOutDone)
      .reduce((sum, row) => sum + getQty(row), 0);

    // Exact StateCard logic: resolvedStockIn - resolvedStockOutQty - resolvedSalesQty - approvedReturnsQty
    const rawCurrentStock =
      resolvedStockIn -
      resolvedStockOutQty -
      resolvedSalesQty -
      approvedReturnsQty;

    const slices = [
      { name: 'Net Profit', value: Math.max(0, finalNetProfit), color: '#16a34a' },
      { name: 'Expenses', value: Math.max(0, finalExpenses), color: '#4ade80' },
      { name: 'Cancelled', value: Math.max(0, cancelledAmt), color: '#f43f5e' },
    ].filter((s) => s.value > 0);

    if (slices.length === 0) {
      slices.push({ name: 'Empty', value: 1, color: '#dcfce7' });
    }

    return {
      grossSales: gross,
      cancelledReturnsAmount: cancelledAmt,
      cancelledReturnsQty: cancelledQty,
      netSales: finalNetSales,
      totalExpenses: finalExpenses,
      netProfit: finalNetProfit,
      currentStock: rawCurrentStock,
      netAdjustmentQty: adjNet,
      approvedReturnsCount: approvedReturnsQty,
      chartData: slices,
    };
  }, [
    salesList,
    expensesList,
    returnsList,
    stockInList,
    stockOutList,
    adjustmentsList,
    startDate,
    endDate,
    applyDateFilter,
  ]);

  return (
    <section className="w-full rounded-3xl border border-emerald-200/80 bg-[#f4fbf6] p-5 md:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-emerald-100 border border-emerald-200 text-amber-500 flex items-center justify-center">
            <Trophy className="w-4 h-4" />
          </div>
          <h2 className="text-base md:text-lg font-bold text-[#0b172a] tracking-tight">
            Profit Summary
          </h2>
        </div>

        <div className="rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-xs font-semibold text-emerald-700 tabular-nums">
          Current Stock: {loading ? '...' : currentStock.toLocaleString()}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-6 relative h-52 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={86}
                startAngle={90}
                endAngle={-270}
                stroke="none"
              >
                {chartData.map((entry, idx) => (
                  <Cell key={`slice-${idx}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, name) =>
                  name === 'Empty' ? ['$0', 'No Data'] : [formatCurrency(value), name]
                }
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid #d1fae5',
                  fontSize: '11px',
                  fontWeight: 600,
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className={`text-lg md:text-xl font-extrabold tabular-nums ${
                netProfit >= 0 ? 'text-[#2563eb]' : 'text-[#dc2626]'
              }`}
            >
              {loading ? '...' : formatCurrency(netProfit)}
            </span>
            <span className="text-[11px] font-medium text-[#2563eb]">
              Net Profit
            </span>
          </div>
        </div>

        <div className="md:col-span-6 space-y-3 text-xs md:text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a]" />
              Sales (Net)
            </span>
            <div className="text-right tabular-nums">
              <div className="font-bold text-slate-900">
                {loading ? '...' : formatCurrency(netSales)}
              </div>
              {cancelledReturnsAmount > 0 && (
                <div className="text-[11px] font-medium text-rose-600">
                  {formatCurrency(grossSales)} - {formatCurrency(cancelledReturnsAmount)} cancel
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e]" />
              Cancelled Returns
            </span>
            <div className="text-right tabular-nums">
              <div className="font-bold text-rose-600">
                {loading
                  ? '...'
                  : `-${formatCurrency(cancelledReturnsAmount).replace('-', '')}`}
              </div>
              {cancelledReturnsQty > 0 && (
                <div className="text-[11px] font-medium text-rose-600">
                  -{cancelledReturnsQty} cancel
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4ade80]" />
              Expenses
            </span>
            <span className="font-bold text-slate-900 tabular-nums">
              {loading ? '...' : formatCurrency(totalExpenses)}
            </span>
          </div>

          <div className="border-t border-emerald-200/80 pt-3 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-semibold text-slate-700">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" />
              Net Profit
            </span>
            <span
              className={`font-bold tabular-nums ${
                netProfit >= 0 ? 'text-[#2563eb]' : 'text-[#dc2626]'
              }`}
            >
              {loading ? '...' : formatCurrency(netProfit)}
            </span>
          </div>

          <div className="pt-1 flex items-start justify-between gap-3">
            <span className="flex items-start gap-2 font-medium text-slate-600 leading-snug">
              <span className="w-2 h-4 rounded-full bg-[#16a34a] mt-0.5 shrink-0" />
              <span>
                Current
                <br />
                Stock
              </span>
            </span>
            <div className="text-right leading-snug tabular-nums">
              <div className="font-bold text-slate-900">
                {loading ? '...' : currentStock.toLocaleString()}
              </div>
              {approvedReturnsCount > 0 && (
                <div className="text-[11px] font-medium text-rose-600">
                  -{approvedReturnsCount} approved
                  <br />
                  returns
                </div>
              )}
              {approvedReturnsCount === 0 && netAdjustmentQty !== 0 && (
                <div
                  className={`text-[11px] font-medium ${
                    netAdjustmentQty >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {netAdjustmentQty >= 0 ? '+' : ''}
                  {netAdjustmentQty} adj
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp, Wallet, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { getSales } from '../../api/salesApi';
import { getAllExpenses } from '../../api/expensesApi';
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
  return `${sign}$${Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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
    item?.total ??
    item?.grandTotal ??
    item?.price;
  if (direct !== undefined && direct !== null && direct !== '') {
    return toSafeNumber(direct, 0);
  }
  const qty = toSafeNumber(item?.qty ?? item?.quantity ?? 0, 0);
  const unitPrice = toSafeNumber(item?.unitPrice ?? 0, 0);
  return qty * unitPrice;
};

const getExpenseAmount = (item) =>
  toSafeNumber(
    item?.amount ??
      item?.totalAmount ??
      item?.total ??
      item?.cost ??
      item?.price ??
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

const getItemDateStr = (item) => {
  const raw = item?.date || item?.createdAt || item?.updatedAt || '';
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(raw).trim())) {
    return String(raw).trim();
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Mogadishu' }).format(d);
};

const isWithinRange = (dateStr, startDate, endDate, enabled) => {
  if (!enabled || !dateStr) return true;
  if (startDate && dateStr < startDate) return false;
  if (endDate && dateStr > endDate) return false;
  return true;
};

export default function FinancialCards({
  rangeLabel,
  dateFilter,
  applyDateFilter = false,
  revenueOverride,
  expensesOverride,
  refreshKey = 0,
}) {
  const [metrics, setMetrics] = useState({
    revenue: 0,
    expenses: 0,
    netProfit: 0,
    marginPct: 0,
    loading: revenueOverride === undefined || expensesOverride === undefined,
    errorMsg: '',
  });

  useEffect(() => {
    if (revenueOverride !== undefined && expensesOverride !== undefined) {
      const rev = toSafeNumber(revenueOverride, 0);
      const exp = toSafeNumber(expensesOverride, 0);
      const net = rev - exp;
      const marginPct = rev > 0 ? Math.max(-100, Math.min(100, (net / rev) * 100)) : 0;
      setMetrics({
        revenue: rev,
        expenses: exp,
        netProfit: net,
        marginPct,
        loading: false,
        errorMsg: '',
      });
      return;
    }

    let cancelled = false;

    const loadFinancials = async () => {
      setMetrics((prev) => ({ ...prev, loading: true, errorMsg: '' }));

      const [salesSettled, expensesSettled, returnsSettled] = await Promise.allSettled([
        getSales(),
        getAllExpenses(),
        returnsApi?.getAllReturns ? returnsApi.getAllReturns() : Promise.resolve([]),
      ]);

      if (cancelled) return;

      const startDate = dateFilter?.startDate;
      const endDate = dateFilter?.endDate;

      const salesPayload = salesSettled.status === 'fulfilled' ? salesSettled.value : null;
      const salesList = extractList(salesPayload, ['sales', 'items']).filter(
        (row) =>
          normalizeStatus(row) !== 'cancelled' &&
          isWithinRange(getItemDateStr(row), startDate, endDate, applyDateFilter)
      );

      const expensesPayload =
        expensesSettled.status === 'fulfilled' ? expensesSettled.value : null;
      const expensesList = extractList(expensesPayload, ['expenses', 'items']).filter(
        (row) =>
          normalizeStatus(row) !== 'cancelled' &&
          isWithinRange(getItemDateStr(row), startDate, endDate, applyDateFilter)
      );

      const returnsPayload =
        returnsSettled.status === 'fulfilled' ? returnsSettled.value : null;
      const returnsList = extractList(returnsPayload, ['returns', 'items']).filter(
        (row) =>
          isWithinRange(getItemDateStr(row), startDate, endDate, applyDateFilter)
      );

      const cancelledReturnsAmount = returnsList
        .filter((row) => normalizeStatus(row) === 'cancelled')
        .reduce((sum, row) => sum + getReturnAmount(row), 0);

      const computedSalesTotal = salesList.reduce(
        (sum, row) => sum + getSaleAmount(row),
        0
      );
      const apiTotalSales = salesPayload?.stats?.totalSales;
      const grossRevenue =
        !applyDateFilter && apiTotalSales !== undefined && apiTotalSales !== null
          ? toSafeNumber(apiTotalSales, computedSalesTotal)
          : computedSalesTotal;

      const revenue =
        revenueOverride !== undefined
          ? toSafeNumber(revenueOverride, 0)
          : Math.max(0, grossRevenue - cancelledReturnsAmount);

      const expenses =
        expensesOverride !== undefined
          ? toSafeNumber(expensesOverride, 0)
          : expensesList.reduce((sum, row) => sum + getExpenseAmount(row), 0);

      // Net Profit = Total Revenue - Total Expenses
      const netProfit = revenue - expenses;
      const marginPct =
        revenue > 0 ? Math.max(-100, Math.min(100, (netProfit / revenue) * 100)) : 0;

      const bothFailed =
        salesSettled.status === 'rejected' && expensesSettled.status === 'rejected';

      setMetrics({
        revenue,
        expenses,
        netProfit,
        marginPct,
        loading: false,
        errorMsg: bothFailed ? 'Xogta revenue iyo expenses lama soo rari karin.' : '',
      });
    };

    loadFinancials();
    return () => {
      cancelled = true;
    };
  }, [dateFilter, applyDateFilter, revenueOverride, expensesOverride, refreshKey]);

  const cards = useMemo(() => {
    const isProfit = metrics.netProfit >= 0;
    const totalFlow = Math.max(1, metrics.revenue + metrics.expenses);
    const revenueShare = Math.round((metrics.revenue / totalFlow) * 100);
    const expenseShare = Math.round((metrics.expenses / totalFlow) * 100);
    const profitShare = Math.min(
      100,
      Math.max(0, Math.abs(Math.round(metrics.marginPct)))
    );

    return [
      {
        key: 'revenue',
        label: 'Total Revenue',
        value: metrics.loading ? '...' : formatCurrency(metrics.revenue),
        pill: `${revenueShare}% flow`,
        pillClass: 'bg-emerald-100/80 text-emerald-800',
        icon: TrendingUp,
        iconWrap:
          'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-sm shadow-emerald-200',
        cardBorder: 'border-emerald-100 hover:border-emerald-200',
        cardBg: 'bg-gradient-to-br from-white via-white to-emerald-50/40',
        barBg: 'bg-emerald-100',
        barFill: 'bg-emerald-500',
        barWidth: `${revenueShare}%`,
        note: 'Sales minus cancelled returns',
      },
      {
        key: 'expenses',
        label: 'Total Expenses',
        value: metrics.loading ? '...' : formatCurrency(metrics.expenses),
        pill: `${expenseShare}% flow`,
        pillClass: 'bg-amber-100/80 text-amber-800',
        icon: Wallet,
        iconWrap:
          'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-200',
        cardBorder: 'border-amber-100 hover:border-amber-200',
        cardBg: 'bg-gradient-to-br from-white via-white to-amber-50/40',
        barBg: 'bg-amber-100',
        barFill: 'bg-amber-500',
        barWidth: `${expenseShare}%`,
        note: 'All recorded expenses',
      },
      {
        key: 'profit',
        label: 'Net Profit',
        value: metrics.loading ? '...' : formatCurrency(metrics.netProfit),
        pill: isProfit ? `${metrics.marginPct.toFixed(1)}% margin` : 'Deficit',
        pillClass: isProfit
          ? 'bg-sky-100/80 text-sky-800'
          : 'bg-rose-100/80 text-rose-700',
        icon: isProfit ? ArrowUpRight : ArrowDownRight,
        iconWrap: isProfit
          ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-200'
          : 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-sm shadow-rose-200',
        cardBorder: isProfit
          ? 'border-sky-100 hover:border-sky-200'
          : 'border-rose-100 hover:border-rose-200',
        cardBg: isProfit
          ? 'bg-gradient-to-br from-white via-white to-sky-50/40'
          : 'bg-gradient-to-br from-white via-white to-rose-50/40',
        barBg: isProfit ? 'bg-sky-100' : 'bg-rose-100',
        barFill: isProfit ? 'bg-sky-500' : 'bg-rose-500',
        barWidth: `${profitShare}%`,
        note: 'Total Revenue − Total Expenses',
      },
    ];
  }, [metrics]);

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.key}
            className={`rounded-3xl border ${card.cardBorder} ${card.cardBg} shadow-[0_8px_30px_rgb(0,0,0,0.03)] p-5 transition hover:-translate-y-0.5`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-2xl ${card.iconWrap} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-6 h-6" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500 truncate">
                    {card.label}
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                    {card.value}
                  </p>
                </div>
              </div>

              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 ${card.pillClass}`}
              >
                {card.pill}
              </span>
            </div>

            <div className="mt-4">
              <div className={`h-1.5 w-full rounded-full overflow-hidden ${card.barBg}`}>
                <div
                  className={`h-full rounded-full transition-all duration-500 ${card.barFill}`}
                  style={{ width: card.barWidth }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-slate-400">
                <span className="truncate">{card.note}</span>
                <span className="whitespace-nowrap shrink-0">{rangeLabel}</span>
              </div>
            </div>
          </div>
        );
      })}

      {metrics.errorMsg && (
        <p className="md:col-span-3 text-xs font-medium text-amber-700">
          {metrics.errorMsg}
        </p>
      )}
    </section>
  );
}
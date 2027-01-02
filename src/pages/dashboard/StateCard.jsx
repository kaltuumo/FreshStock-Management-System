import React, { useEffect, useState } from 'react';
import {
  PackagePlus,
  PackageMinus,
  ShoppingCart,
  Box,
  BadgeDollarSign,
  Wallet,
  TrendingUp,
} from 'lucide-react';

import { getStockIn } from '../../api/StockInApi';
import stockOutApi from '../../api/stockOutApi';
import { getSales } from '../../api/salesApi';
import { returnsApi } from '../../api/returnsApi';
import { stockAdjustmentsApi } from '../../api/stockAdjustmentsApi';

const DEFAULT_STATS = {
  totalStockIn: 0,
  baseStockIn: 0,
  adjustmentIncreaseQty: 0,
  adjustmentDecreaseQty: 0,
  netAdjustmentQty: 0,
  periodNetAdjustmentQty: 0,
  totalStockInValue: 0,
  totalStockOut: 0,
  pendingStockOutQty: 0,
  totalSalesQty: 0,
  totalReturnsQty: 0,
  approvedReturnsQty: 0,
  cancelledReturnsQty: 0,
  pendingReturnsQty: 0,
  currentStock: 0,
  totalSales: 0,
  grossSales: 0,
  approvedReturnsAmount: 0,
  cancelledReturnsAmount: 0,
  todaysSales: 0,
  todaysGrossSales: 0,
  todaysCancelledReturnsAmount: 0,
  stockVsSales: 0,
};

const toSafeNumber = (val, fallback = 0) => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.-]/g, '').trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : fallback;
  }
  return fallback;
};

const formatNumber = (val) => toSafeNumber(val, 0).toLocaleString();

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
  if (Array.isArray(payload.sales)) return payload.sales;
  if (Array.isArray(payload.stockOuts)) return payload.stockOuts;
  if (Array.isArray(payload.returns)) return payload.returns;
  if (Array.isArray(payload.adjustments)) return payload.adjustments;
  if (Array.isArray(payload.stockAdjustments)) return payload.stockAdjustments;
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

const getAmount = (item) => {
  const direct =
    item?.amount ??
    item?.totalAmount ??
    item?.totalCost ??
    item?.total ??
    item?.grandTotal;
  if (direct !== undefined && direct !== null && direct !== '') {
    return toSafeNumber(direct, 0);
  }
  const qty = getQuantity(item);
  const unitPrice = toSafeNumber(item?.unitPrice ?? item?.price ?? 0, 0);
  return qty * unitPrice;
};

const getReturnAmount = (item) =>
  toSafeNumber(
    item?.refundAmount ?? item?.returnAmount ?? item?.amount ?? item?.totalAmount ?? 0,
    0
  );

const getMogadishuDate = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Mogadishu' }).format(d);
};

const getRowDateStr = (row) => {
  if (row?.date && /^\d{4}-\d{2}-\d{2}$/.test(String(row.date).trim())) {
    return String(row.date).trim();
  }
  return getMogadishuDate(row?.createdAt || row?.updatedAt || row?.date);
};

// Date Picker wuxuu saameeyaa cards-ka oo dhan marka laga reebo Total Stock In.
const isWithinDateRange = (row, dateFilter) => {
  const startDate = String(dateFilter?.startDate || '').slice(0, 10);
  const endDate = String(dateFilter?.endDate || '').slice(0, 10);
  if (!startDate && !endDate) return true;
  const rowDate = getRowDateStr(row);
  if (!rowDate) return false;
  if (startDate && rowDate < startDate) return false;
  if (endDate && rowDate > endDate) return false;
  return true;
};

const hasActiveDateFilter = (dateFilter) =>
  Boolean(dateFilter?.startDate || dateFilter?.endDate);

const normalizeStatus = (row) =>
  String(row?.status ?? row?.returnStatus ?? row?.approvalStatus ?? '')
    .trim()
    .toLowerCase();

// Stock Out: kaliya 'Done' ayaa lagu xisaabiyaa stock-ka; 'Pending' lama xisaabiyo.
const isStockOutDone = (row) => {
  const status = normalizeStatus(row);
  if (status === 'cancelled' || status === 'pending') return false;
  return status === 'done' || status === '';
};

function MiniSparkline({ stroke = '#10b981', fill = 'rgba(16,185,129,0.12)' }) {
  return (
    <svg viewBox="0 0 120 32" className="w-full h-7 mt-2 overflow-visible" fill="none">
      <path
        d="M0 24 C 18 22, 26 12, 42 16 C 58 20, 68 8, 86 12 C 100 15, 110 7, 120 9 L 120 32 L 0 32 Z"
        fill={fill}
      />
      <path
        d="M0 24 C 18 22, 26 12, 42 16 C 58 20, 68 8, 86 12 C 100 15, 110 7, 120 9"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function StateCard({
  stats: externalStats,
  salesHistory,
  dateFilter,
  onStatsChange,
  refreshKey = 0,
}) {
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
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

  useEffect(() => {
    let cancelled = false;

    const fetchStats = async () => {
      setLoading(true);
      setErrorMsg('');

      const [
        stockInResult,
        stockOutListResult,
        stockOutStatsResult,
        salesResult,
        returnsResult,
        adjustmentsResult,
      ] = await Promise.allSettled([
        getStockIn('/all-stockin'),
        stockOutApi.getAll(),
        stockOutApi.getStatistics(),
        getSales(),
        returnsApi.getAllReturns(),
        stockAdjustmentsApi.getAllAdjustments(),
      ]);

      if (cancelled) return;

      let baseStockIn = 0;
      let periodStockInQty = 0;
      let totalStockInValue = 0;
      let hadError = false;

      if (stockInResult.status === 'fulfilled') {
        const allStockInList = extractList(stockInResult.value, ['stockIns']);
        const periodStockInList = allStockInList.filter((row) =>
          isWithinDateRange(row, dateFilter)
        );

        // Total Stock In waa global, date filter ma saameynayo.
        baseStockIn = allStockInList.reduce(
          (sum, item) => sum + getQuantity(item), 0
        );
        periodStockInQty = periodStockInList.reduce(
          (sum, item) => sum + getQuantity(item), 0
        );
        totalStockInValue = periodStockInList.reduce(
          (sum, item) => sum + getAmount(item), 0
        );
      } else {
        hadError = true;
      }

      // Global adjustments: Total Stock In. Period adjustments: cards-ka kale.
      let adjustmentIncreaseQty = 0;
      let adjustmentDecreaseQty = 0;
      let periodAdjustmentIncreaseQty = 0;
      let periodAdjustmentDecreaseQty = 0;

      if (adjustmentsResult.status === 'fulfilled') {
        const allAdjList = extractList(adjustmentsResult.value, [
          'adjustments',
          'stockAdjustments',
        ]).filter((row) => normalizeStatus(row) !== 'cancelled');

        const periodAdjList = allAdjList.filter((row) =>
          isWithinDateRange(row, dateFilter)
        );

        allAdjList.forEach((row) => {
          const signedQty = getAdjustmentSignedQty(row);
          if (signedQty >= 0) adjustmentIncreaseQty += signedQty;
          else adjustmentDecreaseQty += Math.abs(signedQty);
        });

        periodAdjList.forEach((row) => {
          const signedQty = getAdjustmentSignedQty(row);
          if (signedQty >= 0) periodAdjustmentIncreaseQty += signedQty;
          else periodAdjustmentDecreaseQty += Math.abs(signedQty);
        });
      }

      const netAdjustmentQty = adjustmentIncreaseQty - adjustmentDecreaseQty;
      const periodNetAdjustmentQty =
        periodAdjustmentIncreaseQty - periodAdjustmentDecreaseQty;

      let stockOutList = [];
      let hasStockOutApiData = false;
      if (stockOutListResult.status === 'fulfilled') {
        const allStockOutList = extractList(stockOutListResult.value, [
          'stockOuts',
          'stockout',
          'items',
        ]);
        stockOutList = allStockOutList.filter(
          (row) =>
            normalizeStatus(row) !== 'cancelled' &&
            isWithinDateRange(row, dateFilter)
        );
        hasStockOutApiData = allStockOutList.length > 0;
      } else {
        hadError = true;
      }

      const stockOutApiStats =
        stockOutStatsResult.status === 'fulfilled'
          ? stockOutStatsResult.value?.data || stockOutStatsResult.value || {}
          : {};

      const doneStockOutList = stockOutList.filter(isStockOutDone);
      const pendingStockOutList = stockOutList.filter(
        (row) => normalizeStatus(row) === 'pending'
      );

      const computedStockOutQty = doneStockOutList.reduce(
        (sum, row) => sum + getQuantity(row),
        0
      );
      const pendingStockOutQty = pendingStockOutList.reduce(
        (sum, row) => sum + getQuantity(row),
        0
      );

      const resolvedBaseStockIn =
        externalStats?.totalStockIn !== undefined && baseStockIn === 0
          ? toSafeNumber(externalStats.totalStockIn, 0)
          : baseStockIn;

      // Total Stock In includes net Stock Adjustments (+ increase / - decrease)
      const resolvedStockIn = resolvedBaseStockIn + netAdjustmentQty;

      const resolvedStockInValue =
        !hasActiveDateFilter(dateFilter) &&
        externalStats?.totalStockInValue !== undefined &&
        totalStockInValue === 0
          ? toSafeNumber(externalStats.totalStockInValue, 0)
          : totalStockInValue;

      const apiOutQty = toSafeNumber(
        stockOutApiStats.totalQuantity ?? stockOutApiStats.totalStockOut,
        0
      );

      // Kaliya Done Stock Out ayaa lagu xisaabiyaa; Pending lama daro
      const resolvedStockOutQty = hasStockOutApiData
        ? computedStockOutQty
        : hasActiveDateFilter(dateFilter)
          ? 0
          : apiOutQty > 0
            ? apiOutQty
            : toSafeNumber(externalStats?.totalStockOut, 0);

      let salesPayload = null;
      let salesList = [];
      let hasSalesApiData = false;
      if (salesResult.status === 'fulfilled') {
        salesPayload = salesResult.value;
        const allSalesList = extractList(salesPayload, ['sales', 'items']);
        salesList = allSalesList.filter(
          (row) =>
            normalizeStatus(row) !== 'cancelled' &&
            isWithinDateRange(row, dateFilter)
        );
        hasSalesApiData = allSalesList.length > 0;
      } else {
        hadError = true;
      }

      const historyList = Array.isArray(salesHistory)
        ? salesHistory.filter(
            (row) =>
              normalizeStatus(row) !== 'cancelled' &&
              isWithinDateRange(row, dateFilter)
          )
        : [];
      const effectiveSalesList = hasSalesApiData ? salesList : historyList;

      const computedSalesQty = effectiveSalesList.reduce(
        (sum, row) => sum + getQuantity(row),
        0
      );
      const computedGrossSales = effectiveSalesList.reduce(
        (sum, row) => sum + getAmount(row),
        0
      );

      // Wadarta Sales ee date range-ka la doortay.
      const computedTodaysGrossSales = effectiveSalesList.reduce(
        (sum, row) => sum + getAmount(row),
        0
      );

      const apiSalesStats = salesPayload?.stats ?? salesPayload?.data?.stats ?? {};
      const resolvedSalesQty = hasSalesApiData || historyList.length > 0
        ? computedSalesQty
        : hasActiveDateFilter(dateFilter)
          ? 0
          : toSafeNumber(
              apiSalesStats.totalQuantity ?? externalStats?.totalSalesQty,
              0
            );

      const grossSales = hasSalesApiData || historyList.length > 0
        ? computedGrossSales
        : hasActiveDateFilter(dateFilter)
          ? 0
          : toSafeNumber(
              apiSalesStats.totalSales ?? externalStats?.totalSales,
              0
            );

      let approvedReturnsQty = 0;
      let cancelledReturnsQty = 0;
      let pendingReturnsQty = 0;
      let approvedReturnsAmount = 0;
      let cancelledReturnsAmount = 0;
      let todaysCancelledReturnsAmount = 0;

      if (returnsResult.status === 'fulfilled') {
        const returnsList = extractList(returnsResult.value, ['returns']).filter(
          (row) => isWithinDateRange(row, dateFilter)
        );
        const customerReturns = returnsList.filter(
          (row) => String(row?.type || '').trim().toLowerCase() === 'customer'
        );
        const approvedCustomerReturns = customerReturns.filter(
          (row) => normalizeStatus(row) === 'approved'
        );
        const cancelledCustomerReturns = customerReturns.filter((row) => {
          const st = normalizeStatus(row);
          return st === 'cancelled' || st === 'canceled';
        });

        approvedReturnsQty = approvedCustomerReturns.reduce(
          (sum, row) => sum + getQuantity(row),
          0
        );
        cancelledReturnsQty = cancelledCustomerReturns.reduce(
          (sum, row) => sum + getQuantity(row),
          0
        );
        approvedReturnsAmount = approvedCustomerReturns.reduce(
          (sum, row) => sum + getReturnAmount(row),
          0
        );
        cancelledReturnsAmount = cancelledCustomerReturns.reduce(
          (sum, row) => sum + getReturnAmount(row),
          0
        );
        todaysCancelledReturnsAmount = cancelledReturnsAmount;
        pendingReturnsQty = returnsList
          .filter((row) => normalizeStatus(row) === 'pending')
          .reduce((sum, row) => sum + getQuantity(row), 0);
      } else {
        hadError = true;
      }

      // ✅ Cancelled Returns -> laga jarayaa Total Sales Qty
      const netSalesQty = Math.max(0, resolvedSalesQty - cancelledReturnsQty);

      const netSales = Math.max(0, grossSales - cancelledReturnsAmount);

      const fallbackTodaysGross =
        hasSalesApiData || historyList.length > 0
          ? computedTodaysGrossSales
          : hasActiveDateFilter(dateFilter)
            ? 0
            : toSafeNumber(
                apiSalesStats.todaySales ??
                  apiSalesStats.todaysSales ??
                  externalStats?.todaysSales,
                0
              );

      const resolvedTodaysSales = Math.max(
        0,
        fallbackTodaysGross - todaysCancelledReturnsAmount
      );

      // ✅ Approved Returns -> laga jarayaa Current Stock
      const periodStockIn = periodStockInQty + periodNetAdjustmentQty;

      const rawCurrentStock =
        periodStockIn -
        resolvedStockOutQty -
        resolvedSalesQty -
        approvedReturnsQty;

      const stockVsSales = resolvedStockInValue - netSales;

      const finalStats = {
        totalStockIn: resolvedStockIn,
        baseStockIn: resolvedBaseStockIn,
        adjustmentIncreaseQty,
        adjustmentDecreaseQty,
        netAdjustmentQty,
        periodNetAdjustmentQty,
        totalStockInValue: resolvedStockInValue,
        totalStockOut: resolvedStockOutQty,
        pendingStockOutQty,
        totalSalesQty: netSalesQty,
        totalReturnsQty: approvedReturnsQty,
        approvedReturnsQty,
        cancelledReturnsQty,
        pendingReturnsQty,
        currentStock: rawCurrentStock,
        totalSales: netSales,
        grossSales,
        approvedReturnsAmount,
        cancelledReturnsAmount,
        todaysSales: resolvedTodaysSales,
        todaysGrossSales: fallbackTodaysGross,
        todaysCancelledReturnsAmount,
        stockVsSales,
      };

      setStats(finalStats);

      if (typeof onStatsChange === 'function') {
        onStatsChange(finalStats);
      }

      if (hadError) {
        setErrorMsg('Qaar ka mid ah xogta stats-ka lama soo rari karin.');
      }
      setLoading(false);
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [externalStats, salesHistory, dateFilter, refreshKey, internalRefresh, onStatsChange]);

  const adjBadge =
    stats.netAdjustmentQty > 0
      ? `+${formatNumber(stats.netAdjustmentQty)} adj`
      : stats.netAdjustmentQty < 0
        ? `${formatNumber(stats.netAdjustmentQty)} adj`
        : '+8%';

  const cards = [
    {
      label: 'Total Stock In',
      value: loading ? '...' : formatNumber(stats.totalStockIn),
      badge: adjBadge,
      badgeColor:
        stats.netAdjustmentQty < 0 ? 'text-rose-600' : 'text-emerald-600',
      sub:
        stats.netAdjustmentQty !== 0
          ? `Base ${formatNumber(stats.baseStockIn)} ${
              stats.netAdjustmentQty >= 0 ? '+' : ''
            }${formatNumber(stats.netAdjustmentQty)} adj`
          : null,
      icon: PackagePlus,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      stroke: '#10b981',
      fill: 'rgba(16,185,129,0.12)',
    },
    {
      label: 'Stock In Value',
      value: loading ? '...' : formatCurrency(stats.totalStockInValue),
      badge: '+8%',
      badgeColor: 'text-emerald-600',
      icon: Wallet,
      iconBg: 'bg-green-50 text-green-600 border-green-200',
      stroke: '#16a34a',
      fill: 'rgba(22,163,74,0.12)',
    },
    {
      label: 'Total Stock Out',
      value: loading ? '...' : formatNumber(stats.totalStockOut),
      badge: stats.pendingStockOutQty > 0 ? `${formatNumber(stats.pendingStockOutQty)} pending` : '+0%',
      badgeColor: stats.pendingStockOutQty > 0 ? 'text-amber-600' : 'text-slate-400',
      sub: stats.pendingStockOutQty > 0 ? 'Done only in stock calc' : null,
      icon: PackageMinus,
      iconBg: 'bg-rose-50 text-rose-600 border-rose-200',
      stroke: '#f43f5e',
      fill: 'rgba(244,63,94,0.12)',
    },
    {
      label: 'Total Sales Qty',
      value: loading ? '...' : formatNumber(stats.totalSalesQty),
      badge: '+14%',
      badgeColor: 'text-blue-600',
      sub:
        stats.cancelledReturnsQty > 0
          ? `-${formatNumber(stats.cancelledReturnsQty)} cancelled returns`
          : null,
      icon: ShoppingCart,
      iconBg: 'bg-blue-50 text-blue-600 border-blue-200',
      stroke: '#3b82f6',
      fill: 'rgba(59,130,246,0.12)',
    },
    {
      label: 'Current Stock',
      value: loading ? '...' : formatNumber(stats.currentStock),
      badge:
        stats.approvedReturnsQty > 0
          ? `-${formatNumber(stats.approvedReturnsQty)} ret`
          : null,
      badgeColor: 'text-rose-600',
      sub:
        stats.approvedReturnsQty > 0
          ? `-${formatNumber(stats.approvedReturnsQty)} approved returns`
          : stats.periodNetAdjustmentQty !== 0
            ? `${stats.periodNetAdjustmentQty >= 0 ? '+' : ''}${formatNumber(
                stats.periodNetAdjustmentQty
              )} adj`
            : null,
      icon: Box,
      iconBg: 'bg-purple-50 text-purple-600 border-purple-200',
      stroke: '#8b5cf6',
      fill: 'rgba(139,92,246,0.12)',
    },
    {
      label: 'Total Sales (Net)',
      value: loading ? '...' : formatCurrency(stats.totalSales),
      sub:
        stats.cancelledReturnsAmount > 0
          ? `${formatCurrency(stats.grossSales)} - ${formatCurrency(stats.cancelledReturnsAmount)} cancelled`
          : null,
      icon: BadgeDollarSign,
      iconBg: 'bg-amber-50 text-amber-600 border-amber-200',
      stroke: '#f59e0b',
      fill: 'rgba(245,158,11,0.12)',
    },
    {
      label: 'Sales in Selected Period (Net)',
      value: loading ? '...' : formatCurrency(stats.todaysSales),
      sub:
        stats.todaysCancelledReturnsAmount > 0
          ? `${formatCurrency(stats.todaysGrossSales)} - ${formatCurrency(stats.todaysCancelledReturnsAmount)} cancelled`
          : null,
      icon: BadgeDollarSign,
      iconBg: 'bg-teal-50 text-teal-600 border-teal-200',
      stroke: '#14b8a6',
      fill: 'rgba(20,184,166,0.12)',
    },
    {
      label: 'Stock In - Net Sales',
      value: loading ? '...' : formatCurrency(stats.stockVsSales),
      sub: 'Stock In Value - Net Sales',
      icon: TrendingUp,
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200',
      stroke: '#6366f1',
      fill: 'rgba(99,102,241,0.12)',
    },
  ];

  return (
    <div className="mb-6">
      {errorMsg && (
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow transition"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-11 h-11 rounded-xl border ${card.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-gray-500 truncate">
                    {card.label}
                  </p>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <p className="text-xl font-extrabold text-gray-900">
                      {card.value}
                    </p>
                    {card.badge && (
                      <span className={`text-[11px] font-bold ${card.badgeColor}`}>
                        {card.badge}
                      </span>
                    )}
                  </div>
                  {card.sub && (
                    <p className="text-[11px] font-medium text-gray-500 mt-0.5 truncate">
                      {card.sub}
                    </p>
                  )}
                </div>
              </div>
              <MiniSparkline stroke={card.stroke} fill={card.fill} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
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

const DEFAULT_STATS = {
  totalStockIn: 0,
  totalStockInValue: 0,
  totalStockOut: 0,
  totalSalesQty: 0,
  totalReturnsQty: 0,
  pendingReturnsQty: 0,
  currentStock: 0,
  totalSales: 0,
  todaysSales: 0,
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
  if (Array.isArray(payload.sales)) return payload.sales;
  if (Array.isArray(payload.stockOuts)) return payload.stockOuts;
  if (Array.isArray(payload.returns)) return payload.returns;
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

const getAmount = (item) => {
  const direct =
    item?.amount ??
    item?.totalAmount ??
    item?.totalCost ??
    item?.amountPaid ??
    item?.total;

  if (direct !== undefined && direct !== null && direct !== '') {
    return toSafeNumber(direct, 0);
  }

  const qty = getQuantity(item);
  const unitPrice = toSafeNumber(item?.unitPrice ?? item?.price ?? 0, 0);
  return qty * unitPrice;
};

const getMogadishuDate = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Mogadishu',
  }).format(d);
};

const normalizeStatus = (row) =>
  String(row?.status ?? row?.returnStatus ?? row?.approvalStatus ?? '')
    .trim()
    .toLowerCase();

export default function StateCard({
  stats: externalStats,
  salesHistory,
  refreshKey = 0,
}) {
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [internalRefresh, setInternalRefresh] = useState(0);

  useEffect(() => {
    const handleStockInUpdated = () => {
      setInternalRefresh((prev) => prev + 1);
    };
    window.addEventListener('stockin:updated', handleStockInUpdated);
    return () => {
      window.removeEventListener('stockin:updated', handleStockInUpdated);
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
      ] = await Promise.allSettled([
        getStockIn('/all-stockin'),
        stockOutApi.getAll(),
        stockOutApi.getStatistics(),
        getSales(),
        returnsApi.getAllReturns(),
      ]);

      if (cancelled) return;

      let totalStockIn = 0;
      let totalStockInValue = 0;
      let hadError = false;

      if (stockInResult.status === 'fulfilled') {
        const stockInList = extractList(stockInResult.value, ['stockIns']);
        totalStockIn = stockInList.reduce(
          (sum, item) => sum + getQuantity(item),
          0
        );
        totalStockInValue = stockInList.reduce(
          (sum, item) => sum + getAmount(item),
          0
        );
      } else {
        console.error('StockIn API Error:', stockInResult.reason);
        hadError = true;
      }

      // 1) Stock Out (Qty)
      let stockOutList = [];
      let hasStockOutApiData = false;

      if (stockOutListResult.status === 'fulfilled') {
        stockOutList = extractList(stockOutListResult.value, [
          'stockOuts',
          'stockout',
          'items',
        ]).filter((row) => normalizeStatus(row) !== 'cancelled');
        hasStockOutApiData = stockOutList.length > 0;
      } else {
        console.error('StockOut API Error:', stockOutListResult.reason);
        hadError = true;
      }

      const stockOutApiStats =
        stockOutStatsResult.status === 'fulfilled'
          ? stockOutStatsResult.value?.data || stockOutStatsResult.value || {}
          : {};

      const computedStockOutQty = stockOutList.reduce(
        (sum, row) => sum + getQuantity(row),
        0
      );

      const resolvedStockIn =
        externalStats?.totalStockIn !== undefined && totalStockIn === 0
          ? toSafeNumber(externalStats.totalStockIn, 0)
          : totalStockIn;

      const resolvedStockInValue =
        externalStats?.totalStockInValue !== undefined && totalStockInValue === 0
          ? toSafeNumber(externalStats.totalStockInValue, 0)
          : totalStockInValue;

      const apiOutQty = toSafeNumber(
        stockOutApiStats.totalQuantity ?? stockOutApiStats.totalStockOut,
        0
      );

      const resolvedStockOutQty = hasStockOutApiData
        ? computedStockOutQty
        : apiOutQty > 0
          ? apiOutQty
          : toSafeNumber(externalStats?.totalStockOut, 0);

      // 2) Sales (Qty + Total Sales + Today's Sales)
      let salesPayload = null;
      let salesList = [];
      let hasSalesApiData = false;

      if (salesResult.status === 'fulfilled') {
        salesPayload = salesResult.value;
        salesList = extractList(salesPayload, ['sales', 'items']).filter(
          (row) => normalizeStatus(row) !== 'cancelled'
        );
        hasSalesApiData = salesList.length > 0;
      } else {
        console.error('Sales API Error:', salesResult.reason);
        hadError = true;
      }

      const historyList = Array.isArray(salesHistory)
        ? salesHistory.filter((row) => normalizeStatus(row) !== 'cancelled')
        : [];

      const effectiveSalesList = hasSalesApiData ? salesList : historyList;

      const computedSalesQty = effectiveSalesList.reduce(
        (sum, row) => sum + getQuantity(row),
        0
      );

      const computedTotalSales = effectiveSalesList.reduce(
        (sum, row) => sum + getAmount(row),
        0
      );

      const todayStr = getMogadishuDate(new Date());
      const computedTodaysSales = effectiveSalesList.reduce((sum, row) => {
        const rowDate =
          row?.date && /^\d{4}-\d{2}-\d{2}$/.test(String(row.date).trim())
            ? String(row.date).trim()
            : getMogadishuDate(row?.createdAt || row?.date);
        return rowDate === todayStr ? sum + getAmount(row) : sum;
      }, 0);

      const apiSalesStats = salesPayload?.stats || {};
      const resolvedSalesQty = hasSalesApiData
        ? computedSalesQty
        : historyList.length > 0
          ? computedSalesQty
          : toSafeNumber(
              apiSalesStats.totalQuantity ?? externalStats?.totalSalesQty,
              0
            );

      const resolvedTotalSales = hasSalesApiData
        ? computedTotalSales
        : historyList.length > 0
          ? computedTotalSales
          : toSafeNumber(
              apiSalesStats.totalSales ?? externalStats?.totalSales,
              0
            );

      const resolvedTodaysSales = hasSalesApiData
        ? computedTodaysSales
        : historyList.length > 0
          ? computedTodaysSales
          : toSafeNumber(
              apiSalesStats.todaySales ??
                apiSalesStats.todaysSales ??
                externalStats?.todaysSales,
              0
            );

      // 3) Returns: Kaliya Approved ayaa laga jarayaa Current Stock
      let totalApprovedReturnsQty = 0;
      let pendingReturnsQty = 0;

      if (returnsResult.status === 'fulfilled') {
        const returnsList = extractList(returnsResult.value, ['returns']);

        totalApprovedReturnsQty = returnsList
          .filter((row) => normalizeStatus(row) === 'approved')
          .reduce((sum, row) => sum + getQuantity(row), 0);

        pendingReturnsQty = returnsList
          .filter((row) => normalizeStatus(row) === 'pending')
          .reduce((sum, row) => sum + getQuantity(row), 0);
      } else {
        console.error('Returns API Error:', returnsResult.reason);
      }

      // Current Stock = Stock In - Stock Out - Sales Qty - Approved Returns Qty
      const currentStock = Math.max(
        0,
        resolvedStockIn -
          resolvedStockOutQty -
          resolvedSalesQty -
          totalApprovedReturnsQty
      );

      // Stock In Value - Total Sales
      const stockVsSales = resolvedStockInValue - resolvedTotalSales;

      setStats({
        totalStockIn: resolvedStockIn,
        totalStockInValue: resolvedStockInValue,
        totalStockOut: resolvedStockOutQty,
        totalSalesQty: resolvedSalesQty,
        totalReturnsQty: totalApprovedReturnsQty,
        pendingReturnsQty,
        currentStock,
        totalSales: resolvedTotalSales,
        todaysSales: resolvedTodaysSales,
        stockVsSales,
      });

      if (hadError) {
        setErrorMsg('Qaar ka mid ah xogta stats-ka lama soo rari karin.');
      }
      setLoading(false);
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [externalStats, salesHistory, refreshKey, internalRefresh]);

  const isNegativeDiff = stats.stockVsSales < 0;

  const cards = [
    {
      label: 'Total Stock In',
      value: loading ? '...' : formatNumber(stats.totalStockIn),
      icon: PackagePlus,
      bg: 'bg-emerald-600',
    },
    {
      label: 'Stock In Value',
      value: loading ? '...' : formatCurrency(stats.totalStockInValue),
      icon: Wallet,
      bg: 'bg-lime-600',
    },
    {
      label: 'Total Stock Out',
      value: loading ? '...' : formatNumber(stats.totalStockOut),
      icon: PackageMinus,
      bg: 'bg-rose-600',
    },
    {
      label: 'Total Sales Qty',
      value: loading ? '...' : formatNumber(stats.totalSalesQty),
      icon: ShoppingCart,
      bg: 'bg-blue-600',
    },
    {
      label: 'Current Stock',
      value: loading ? '...' : formatNumber(stats.currentStock),
      sub:
        stats.totalReturnsQty > 0
          ? `-${formatNumber(stats.totalReturnsQty)} approved returns`
          : stats.pendingReturnsQty > 0
            ? `${formatNumber(stats.pendingReturnsQty)} pending (not deducted)`
            : null,
      icon: Box,
      bg: 'bg-purple-600',
    },
    {
      label: 'Total Sales',
      value: loading ? '...' : formatCurrency(stats.totalSales),
      icon: BadgeDollarSign,
      bg: 'bg-amber-600',
    },
    {
      label: "Today's Sales",
      value: loading ? '...' : formatCurrency(stats.todaysSales),
      icon: BadgeDollarSign,
      bg: 'bg-teal-600',
    },
    {
      label: 'Stock In - Sales',
      value: loading ? '...' : formatCurrency(stats.stockVsSales),
      sub: 'Stock In Value - Total Sales',
      subClass: isNegativeDiff ? 'text-rose-600' : 'text-emerald-600',
      icon: TrendingUp,
      bg: isNegativeDiff ? 'bg-rose-600' : 'bg-indigo-600',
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
              className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 shadow-sm"
            >
              <div
                className={`w-12 h-12 rounded-xl ${card.bg} text-white flex items-center justify-center shrink-0`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {card.label}
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {card.value}
                </p>
                {card.sub && (
                  <p
                    className={`text-[11px] font-semibold mt-0.5 ${
                      card.subClass || 'text-rose-600'
                    }`}
                  >
                    {card.sub}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
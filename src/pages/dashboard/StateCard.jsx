import React, { useEffect, useState } from 'react';
import {
  PackagePlus,
  PackageMinus,
  ShoppingCart,
  Box,
  BadgeDollarSign,
} from 'lucide-react';
import { getStockIn } from '../../api/StockInApi';
import stockOutApi from '../../api/stockOutApi';
import { getSales } from '../../api/salesApi';

const DEFAULT_STATS = {
  totalStockIn: 0,
  totalStockOut: 0,
  totalSalesQty: 0,
  currentStock: 0,
  totalSales: 0,
  todaysSales: 0,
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
  return `$${num.toLocaleString(undefined, {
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

export default function StateCard({
  stats: externalStats,
  salesHistory,
  refreshKey = 0,
}) {
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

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
      ] = await Promise.allSettled([
        getStockIn(),
        stockOutApi.getAll(),
        stockOutApi.getStatistics(),
        getSales(),
      ]);

      if (cancelled) return;

      let totalStockIn = 0;
      let hadError = false;

      if (stockInResult.status === 'fulfilled') {
        const stockInList = extractList(stockInResult.value, ['stockIns']);
        totalStockIn = stockInList.reduce(
          (sum, item) => sum + getQuantity(item),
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
        ]).filter(
          (row) => String(row?.status || '').toLowerCase() !== 'cancelled'
        );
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
        salesList = extractList(salesPayload, ['sales', 'history']).filter(
          (row) => String(row?.status || '').toLowerCase() !== 'cancelled'
        );
        hasSalesApiData = salesList.length > 0;
      } else {
        console.error('Sales API Error:', salesResult.reason);
        hadError = true;
      }

      const historyList = Array.isArray(salesHistory)
        ? salesHistory.filter(
            (item) => String(item?.status || '').toLowerCase() !== 'cancelled'
          )
        : [];

      const salesApiStats = salesPayload?.stats || salesPayload?.data?.stats || {};

      const computedSalesQty = salesList.reduce(
        (sum, row) => sum + getQuantity(row),
        0
      );
      const historySalesQty = historyList.reduce(
        (sum, item) => sum + getQuantity(item),
        0
      );

      const resolvedSalesQty = hasSalesApiData
        ? computedSalesQty
        : historySalesQty > 0
          ? historySalesQty
          : toSafeNumber(
              salesApiStats.totalSalesQty ??
                salesApiStats.totalQuantity ??
                externalStats?.totalSalesQty,
              0
            );

      // Current Stock = Total Stock In - Total Stock Out - Total Sales (Qty)
      const currentStock = Math.max(
        0,
        resolvedStockIn - resolvedStockOutQty - resolvedSalesQty
      );

      const computedTotalSales = salesList.reduce(
        (sum, row) => sum + getAmount(row),
        0
      );
      const historyTotalSales = historyList.reduce(
        (sum, item) => sum + getAmount(item),
        0
      );

      const resolvedTotalSales =
        salesApiStats.totalSales !== undefined
          ? toSafeNumber(salesApiStats.totalSales, computedTotalSales)
          : hasSalesApiData
            ? computedTotalSales
            : historyTotalSales;

      const todayKey = getMogadishuDate(new Date());
      const computedTodaySales = salesList
        .filter((row) => {
          const rowDateKey =
            row?.createdDate ||
            row?.updateDate ||
            getMogadishuDate(row?.createdAt);
          return rowDateKey === todayKey;
        })
        .reduce((sum, row) => sum + getAmount(row), 0);

      const resolvedTodaysSales =
        salesApiStats.todaySales !== undefined
          ? toSafeNumber(salesApiStats.todaySales, computedTodaySales)
          : computedTodaySales;

      setStats({
        totalStockIn: resolvedStockIn,
        totalStockOut: resolvedStockOutQty,
        totalSalesQty: resolvedSalesQty,
        currentStock,
        totalSales: resolvedTotalSales,
        todaysSales: resolvedTodaysSales,
      });

      setErrorMsg(
        hadError && resolvedTotalSales === 0 && resolvedStockIn === 0
          ? 'Xogta dashboard-ka lama soo rari karin. Fadlan eeg Console (F12).'
          : ''
      );
      setLoading(false);
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [refreshKey, externalStats, salesHistory]);

  const cards = [
    {
      id: 'stock-in',
      title: 'Total Stock In',
      value: formatNumber(stats.totalStockIn),
      icon: PackagePlus,
      cardClass: 'bg-[#e3f9ec] border-[#c8f0d8]',
      iconClass: 'bg-[#16a34a]',
    },
    {
      id: 'stock-out',
      title: 'Total Stock Out',
      value: formatNumber(stats.totalStockOut),
      icon: PackageMinus,
      cardClass: 'bg-[#fdeaea] border-[#fad4d4]',
      iconClass: 'bg-[#ef4444]',
    },
    {
      id: 'sales-qty',
      title: 'Total Sales (Qty)',
      value: formatNumber(stats.totalSalesQty),
      icon: ShoppingCart,
      cardClass: 'bg-[#f3e8ff] border-[#e9d5ff]',
      iconClass: 'bg-[#9333ea]',
    },
    {
      id: 'current-stock',
      title: 'Current Stock',
      value: formatNumber(stats.currentStock),
      icon: Box,
      cardClass: 'bg-[#e8f2ff] border-[#cfe2ff]',
      iconClass: 'bg-[#2563eb]',
    },
    {
      id: 'total-sales',
      title: 'Total Sales',
      value: formatCurrency(stats.totalSales),
      subtitle: `Today: ${formatCurrency(stats.todaysSales)}`,
      icon: BadgeDollarSign,
      cardClass: 'bg-[#fef6dc] border-[#fae9b5]',
      iconClass: 'bg-[#f59e0b]',
    },
  ];

  return (
    <section className="mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className={`${item.cardClass} rounded-2xl p-5 flex items-center gap-4 shadow-sm border`}
            >
              <div
                className={`w-12 h-12 rounded-xl ${item.iconClass} text-white flex items-center justify-center shrink-0`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700">{item.title}</p>
                <h3 className="text-2xl font-extrabold text-gray-900 mt-0.5">
                  {loading ? '...' : item.value}
                </h3>
                {item.subtitle && (
                  <p className="text-[11px] font-medium text-gray-600 mt-0.5">
                    {loading ? '' : item.subtitle}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {errorMsg && (
        <p className="mt-2 text-xs font-medium text-amber-700">{errorMsg}</p>
      )}
    </section>
  );
}
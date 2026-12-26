import React, { useEffect, useState } from 'react';
import {
  PackagePlus,
  PackageMinus,
  ShoppingCart,
  Box,
  BadgeDollarSign,
} from 'lucide-react';
import { getStockIn } from '../../api/StockInApi';

const DEFAULT_STATS = {
  totalStockIn: 0,
  totalStockOut: 0,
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

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  if (Array.isArray(payload?.stockIns)) return payload.stockIns;
  return [];
};

const getQuantity = (item) =>
  toSafeNumber(
    item?.qty ?? item?.quantity ?? item?.totalQty ?? item?.count ?? 0,
    0
  );

export default function StateCard({ stats: externalStats }) {
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [loading, setLoading] = useState(!externalStats);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (externalStats) {
      const inVal = toSafeNumber(externalStats.totalStockIn, 0);
      const outVal = toSafeNumber(externalStats.totalStockOut, 0);
      const todaySales = toSafeNumber(externalStats.todaysSales, 0);
      setStats({
        totalStockIn: inVal,
        totalStockOut: outVal,
        currentStock:
          externalStats.currentStock !== undefined
            ? toSafeNumber(externalStats.currentStock, 0)
            : inVal - outVal,
        totalSales:
          externalStats.totalSales !== undefined
            ? toSafeNumber(externalStats.totalSales, 0)
            : todaySales,
        todaysSales: todaySales,
      });
      setLoading(false);
      setErrorMsg('');
      return;
    }

    let cancelled = false;

    const fetchStats = async () => {
      setLoading(true);
      setErrorMsg('');

      try {
        const stockInRes = await getStockIn();
        if (cancelled) return;

        const stockInList = extractList(stockInRes);
        const totalStockIn = stockInList.reduce(
          (sum, item) => sum + getQuantity(item),
          0
        );

        setStats({
          totalStockIn,
          totalStockOut: 0,
          currentStock: totalStockIn,
          totalSales: 0,
          todaysSales: 0,
        });
      } catch (err) {
        console.error('Failed to fetch stock stats:', err);
        if (!cancelled) {
          setStats(DEFAULT_STATS);
          setErrorMsg('Xogta dashboard-ka lama soo rari karin.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [externalStats]);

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
      value: formatNumber(stats.totalStockOut),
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
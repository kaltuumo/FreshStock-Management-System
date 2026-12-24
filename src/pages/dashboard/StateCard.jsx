import React, { useEffect, useState } from 'react';
import {
  PackagePlus,
  PackageMinus,
  Box,
  BadgeDollarSign,
} from 'lucide-react';
import { getStockIn } from '../../api/StockInApi';
import { getStockOut } from '../../api/stockOutApi';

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
  if (Array.isArray(payload?.stockOuts)) return payload.stockOuts;
  return [];
};

const getMogadishuToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Mogadishu' }).format(
    new Date()
  );

const normalizeDateStr = (raw) => {
  if (!raw) return '';
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);

  const dmyMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmyMatch) {
    const [, dd, mm, yyyy] = dmyMatch;
    return `${yyyy}-${mm}-${dd}`;
  }

  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Mogadishu',
    }).format(d);
  }
  return '';
};

const getRecordDate = (item) =>
  normalizeDateStr(
    item?.date ||
      item?.saleDate ||
      item?.soldDate ||
      item?.createdDate ||
      item?.createdAt ||
      item?.updatedAt
  );

const getQuantity = (item) =>
  toSafeNumber(
    item?.qty ?? item?.quantity ?? item?.totalQty ?? item?.count ?? 0,
    0
  );

const getSaleAmount = (item) => {
  const direct =
    item?.totalAmount ??
    item?.total_amount ??
    item?.total ??
    item?.totalPrice ??
    item?.saleTotal ??
    item?.grandTotal ??
    item?.amount ??
    item?.subtotal;

  if (direct !== undefined && direct !== null && String(direct).trim() !== '') {
    return toSafeNumber(direct, 0);
  }

  const qty = getQuantity(item);
  const unit = toSafeNumber(
    item?.unit ?? item?.unitPrice ?? item?.rate ?? item?.price ?? 0,
    0
  );
  return qty * unit;
};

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
        rows.push({
          ...item,
          ...entry,
          totalAmount:
            entry.totalAmount ??
            entry.total_amount ??
            entry.total ??
            item.totalAmount ??
            item.total_amount ??
            item.total,
          date:
            entry.date ||
            entry.saleDate ||
            entry.soldDate ||
            entry.createdDate ||
            item.date ||
            item.saleDate ||
            item.createdDate ||
            item.createdAt,
        });
      }
    } else {
      rows.push(item);
    }
  }
  return rows;
};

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
        const [stockInRes, stockOutRes] = await Promise.all([
          getStockIn(),
          getStockOut(),
        ]);

        if (cancelled) return;

        const stockInList = extractList(stockInRes);
        const rawStockOutList = extractList(stockOutRes);
        const stockOutRows = flattenStockOutRecords(rawStockOutList);

        const totalStockIn = stockInList.reduce(
          (sum, item) => sum + getQuantity(item),
          0
        );
        const totalStockOut = stockOutRows.reduce(
          (sum, item) => sum + getQuantity(item),
          0
        );
        const currentStock = totalStockIn - totalStockOut;

        const totalSales = stockOutRows.reduce(
          (sum, item) => sum + getSaleAmount(item),
          0
        );

        const today = getMogadishuToday();
        const todaysSales = stockOutRows.reduce((sum, item) => {
          const recDate = getRecordDate(item);
          return recDate === today ? sum + getSaleAmount(item) : sum;
        }, 0);

        setStats({
          totalStockIn,
          totalStockOut,
          currentStock,
          totalSales,
          todaysSales,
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
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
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
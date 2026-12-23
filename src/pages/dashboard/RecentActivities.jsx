import React, { useEffect, useState } from 'react';
import { Clock, Plus, ShoppingCart, Wallet, ArrowRight } from 'lucide-react';
import { getStockIn } from '../../api/StockInApi';     // U waafaji magaca faylkaaga
import { getStockOut } from '../../api/stockOutApi';   // U waafaji magaca faylkaaga
import { getAllExpenses } from '../../api/expensesApi'; // U waafaji magaca faylkaaga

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

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  if (Array.isArray(payload?.expenses)) return payload.expenses;
  if (Array.isArray(payload?.stockIns)) return payload.stockIns;
  if (Array.isArray(payload?.stockOuts)) return payload.stockOuts;
  return [];
};

const getRawDate = (item) =>
  item?.createdAt ||
  item?.updatedAt ||
  item?.date ||
  item?.saleDate ||
  item?.createdDate ||
  '';

const parseTimestamp = (raw) => {
  if (!raw) return 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(raw).trim())) {
    const t = new Date(`${String(raw).trim()}T12:00:00`).getTime();
    return Number.isNaN(t) ? 0 : t;
  }
  const t = new Date(raw).getTime();
  return Number.isNaN(t) ? 0 : t;
};

const formatActivityTime = (raw) => {
  const ts = parseTimestamp(raw);
  if (!ts) return 'Recent';

  const d = new Date(ts);
  const datePart = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Mogadishu',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);

  const timePart = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Mogadishu',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);

  return `${datePart} • ${timePart}`;
};

const getQuantity = (item) =>
  toSafeNumber(
    item?.qty ?? item?.quantity ?? item?.totalQty ?? item?.count ?? 0,
    0
  );

const getProductName = (item) =>
  item?.productName ||
  item?.product?.name ||
  item?.itemName ||
  item?.name ||
  'Items';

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
  return getQuantity(item) * toSafeNumber(item?.unit ?? item?.unitPrice ?? 0, 0);
};

const getExpenseAmount = (item) =>
  toSafeNumber(
    item?.amount ??
      item?.total ??
      item?.totalAmount ??
      item?.cost ??
      item?.price ??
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
      (Array.isArray(item.items) && item.items) ||
      null;

    if (nested && nested.length > 0) {
      for (const entry of nested) {
        if (!entry || typeof entry !== 'object') continue;
        rows.push({
          ...item,
          ...entry,
          date:
            entry.date ||
            entry.saleDate ||
            entry.createdDate ||
            item.date ||
            item.createdAt,
        });
      }
    } else {
      rows.push(item);
    }
  }
  return rows;
};

export default function RecentActivities({
  items,
  limit = 5,
  onViewAll,
}) {
  const [activities, setActivities] = useState(Array.isArray(items) ? items : []);
  const [loading, setLoading] = useState(!Array.isArray(items));
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (Array.isArray(items)) {
      setActivities(items.slice(0, limit));
      setLoading(false);
      setErrorMsg('');
      return;
    }

    let cancelled = false;

    const loadActivities = async () => {
      setLoading(true);
      setErrorMsg('');

      try {
        const [stockInRes, stockOutRes, expensesRes] = await Promise.all([
          getStockIn(),
          getStockOut(),
          getAllExpenses(),
        ]);

        if (cancelled) return;

        const stockInList = extractList(stockInRes);
        const stockOutList = flattenStockOutRecords(extractList(stockOutRes));
        const expensesList = extractList(expensesRes);

        const stockInActivities = stockInList.map((item, idx) => {
          const qty = getQuantity(item);
          const name = getProductName(item);
          const rawDate = getRawDate(item);
          return {
            id: item?._id || item?.id || `in-${idx}`,
            title: `New Stock In: ${qty} ${name}`,
            time: formatActivityTime(rawDate),
            timestamp: parseTimestamp(rawDate),
            icon: Plus,
            bg: 'bg-[#16a34a]',
          };
        });

        const stockOutActivities = stockOutList.map((item, idx) => {
          const qty = getQuantity(item);
          const name = getProductName(item);
          const customer = item?.customer || item?.customerName;
          const amount = getSaleAmount(item);
          const rawDate = getRawDate(item);
          const label = customer ? `${qty} ${name} (${customer})` : `${qty} ${name}`;
          return {
            id: item?._id || item?.id || `out-${idx}`,
            title: `Sale: ${label} - ${formatCurrency(amount)}`,
            time: formatActivityTime(rawDate),
            timestamp: parseTimestamp(rawDate),
            icon: ShoppingCart,
            bg: 'bg-[#2563eb]',
          };
        });

        const expenseActivities = expensesList.map((item, idx) => {
          const title =
            item?.title ||
            item?.category ||
            item?.description ||
            item?.name ||
            'Expense';
          const amount = getExpenseAmount(item);
          const rawDate = getRawDate(item);
          return {
            id: item?._id || item?.id || `exp-${idx}`,
            title: `Expense: ${title} - ${formatCurrency(amount)}`,
            time: formatActivityTime(rawDate),
            timestamp: parseTimestamp(rawDate),
            icon: Wallet,
            bg: 'bg-[#f59e0b]',
          };
        });

        const merged = [
          ...stockInActivities,
          ...stockOutActivities,
          ...expenseActivities,
        ]
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, limit);

        setActivities(merged);
      } catch (err) {
        console.error('Failed to load recent activities:', err);
        if (!cancelled) {
          setActivities([]);
          setErrorMsg('Recent activities lama soo rari karin.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadActivities();
    return () => {
      cancelled = true;
    };
  }, [items, limit]);

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 h-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#16a34a]" />
          <h3 className="font-bold text-gray-900 text-base">Recent Activities</h3>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-semibold text-[#16a34a] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-gray-500 py-4">Loading...</p>
      ) : errorMsg ? (
        <p className="text-xs font-medium text-amber-700 py-2">{errorMsg}</p>
      ) : activities.length === 0 ? (
        <p className="text-xs text-gray-500 py-4">Ma jiraan dhaqdhaqaaqyo cusub.</p>
      ) : (
        <div className="space-y-4">
          {activities.map((item, idx) => {
            const Icon = item.icon || Clock;
            return (
              <div
                key={item.id || idx}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-full ${item.bg || 'bg-[#16a34a]'} text-white flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="text-xs sm:text-[13px] font-semibold text-gray-800 truncate">
                    {item.title}
                  </p>
                </div>
                <span className="text-[11px] text-gray-500 whitespace-nowrap">
                  {item.time}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
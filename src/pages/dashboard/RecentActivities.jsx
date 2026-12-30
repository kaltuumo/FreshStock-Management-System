import React, { useEffect, useState } from 'react';
import {
  Clock,
  ShoppingCart,
  PackageX,
  Package,
  Wallet,
  ArrowRight,
} from 'lucide-react';
import { getStockIn } from '../../api/StockInApi';
import { getAllExpenses } from '../../api/expensesApi';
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

const formatSignedCurrency = (val, signOverride = null) => {
  const num = toSafeNumber(val, 0);
  const abs = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (signOverride === '+' || signOverride === '-') {
    return `${signOverride}$${abs}`;
  }
  if (num < 0) return `-$${abs}`;
  return `+$${abs}`;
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

const getRawDate = (item) =>
  item?.createdAt ||
  item?.updatedAt ||
  item?.date ||
  item?.saleDate ||
  item?.expenseDate ||
  item?.stockInDate ||
  item?.returnDate ||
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
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);

  return `${datePart} • ${timePart}`;
};

const getQuantity = (item) =>
  toSafeNumber(
    item?.qty ??
      item?.quantity ??
      item?.totalQty ??
      item?.totalQuantity ??
      item?.count ??
      0,
    0
  );

const getAmount = (item) => {
  const direct =
    item?.amount ??
    item?.totalAmount ??
    item?.totalCost ??
    item?.total ??
    item?.refundAmount ??
    item?.returnAmount ??
    item?.price;
  if (direct !== undefined && direct !== null && direct !== '') {
    return toSafeNumber(direct, 0);
  }
  const qty = getQuantity(item);
  const unitPrice = toSafeNumber(item?.unitPrice ?? 0, 0);
  return qty * unitPrice;
};

const getProductName = (item) =>
  item?.productName ||
  item?.product?.name ||
  item?.itemName ||
  item?.name ||
  'Avocado';

const normalizeStatus = (row) =>
  String(row?.status ?? row?.returnStatus ?? row?.approvalStatus ?? '')
    .trim()
    .toLowerCase();

// Helper si StockIn loogu diro token haddii API-gu u baahdo
const fetchStockInSafe = async () => {
  try {
    return await getStockIn('/all-stockin');
  } catch (err) {
    const token = localStorage.getItem('token');
    if (!token) throw err;

    const res = await fetch(
      'https://fresh-stock-management-system-api.vercel.app/api/stockin/all-stockin',
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
    return data;
  }
};

export default function RecentActivities({ items, limit = 5, onViewAll }) {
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
        const [
          salesSettled,
          returnsSettled,
          stockInSettled,
          expensesSettled,
        ] = await Promise.allSettled([
          getSales(),
          returnsApi.getAllReturns(),
          fetchStockInSafe(),
          getAllExpenses(),
        ]);

        if (cancelled) return;

        const salesList =
          salesSettled.status === 'fulfilled'
            ? extractList(salesSettled.value, ['sales', 'items'])
            : [];
        const returnsList =
          returnsSettled.status === 'fulfilled'
            ? extractList(returnsSettled.value, ['returns', 'items'])
            : [];
        const stockInList =
          stockInSettled.status === 'fulfilled'
            ? extractList(stockInSettled.value, ['stockIns', 'stockIn', 'items'])
            : [];
        const expensesList =
          expensesSettled.status === 'fulfilled'
            ? extractList(expensesSettled.value, ['expenses', 'items'])
            : [];

        const saleActivities = salesList.map((item, idx) => {
          const qty = getQuantity(item);
          const name = getProductName(item);
          const amount = getAmount(item);
          const rawDate = getRawDate(item);
          return {
            id: item?._id || item?.id || `sale-${idx}`,
            title: `New sale - ${qty} units of ${name}`,
            time: formatActivityTime(rawDate),
            timestamp: parseTimestamp(rawDate),
            amountText: formatSignedCurrency(amount, '+'),
            icon: ShoppingCart,
            iconBox: 'bg-[#16a34a]',
          };
        });

        const returnActivities = returnsList.map((item, idx) => {
          const qty = getQuantity(item);
          const amount = getAmount(item);
          const rawStatus = normalizeStatus(item);
          const statusLabel = rawStatus
            ? ` (${rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)})`
            : '';
          const rawDate = getRawDate(item);
          return {
            id: item?._id || item?.id || `ret-${idx}`,
            title: `Return${statusLabel} - ${qty} units`,
            time: formatActivityTime(rawDate),
            timestamp: parseTimestamp(rawDate),
            amountText: formatSignedCurrency(amount, '-'),
            icon: PackageX,
            iconBox: 'bg-[#f59e0b]',
          };
        });

        const stockInActivities = stockInList.map((item, idx) => {
          const qty = getQuantity(item);
          const amount = getAmount(item);
          const rawDate = getRawDate(item);
          return {
            id: item?._id || item?.id || `in-${idx}`,
            title: `Stock In - ${qty} units`,
            time: formatActivityTime(rawDate),
            timestamp: parseTimestamp(rawDate),
            amountText: formatSignedCurrency(amount, '+'),
            icon: Package,
            iconBox: 'bg-[#3b82f6]',
          };
        });

        const expenseActivities = expensesList.map((item, idx) => {
          const title =
            item?.title ||
            item?.category ||
            item?.description ||
            item?.name ||
            'Expense';
          const amount = getAmount(item);
          const rawDate = getRawDate(item);
          return {
            id: item?._id || item?.id || `exp-${idx}`,
            title: `Expense - ${title}`,
            time: formatActivityTime(rawDate),
            timestamp: parseTimestamp(rawDate),
            amountText: formatSignedCurrency(amount, '-'),
            icon: Wallet,
            iconBox: 'bg-[#f59e0b]',
          };
        });

        const merged = [
          ...saleActivities,
          ...returnActivities,
          ...stockInActivities,
          ...expenseActivities,
        ]
          .sort((a, b) => b.timestamp - a.timestamp)
          .slice(0, limit);

        setActivities(merged);

        const allFailed =
          salesSettled.status === 'rejected' &&
          returnsSettled.status === 'rejected' &&
          stockInSettled.status === 'rejected' &&
          expensesSettled.status === 'rejected';

        if (allFailed) {
          setErrorMsg('Recent activities lama soo rari karin.');
        }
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
    <div className="w-full max-w-md bg-white rounded-2xl p-3.5 shadow-sm border border-gray-200 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Clock className="w-3.5 h-3.5 text-black shrink-0" />
          <h3 className="font-bold text-black text-xs tracking-tight truncate">
            Recent Activities
          </h3>
        </div>

        <button
          type="button"
          onClick={onViewAll}
          className="text-[10px] font-semibold text-black hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Body */}
      {loading ? (
        <p className="text-[11px] text-black py-3 text-center">Loading...</p>
      ) : errorMsg ? (
        <p className="text-[11px] text-black py-2 text-center">{errorMsg}</p>
      ) : activities.length === 0 ? (
        <p className="text-[11px] text-black py-3 text-center">
          Ma jiraan dhaqdhaqaaqyo cusub.
        </p>
      ) : (
        <div className="space-y-2">
          {activities.map((item, idx) => {
            const Icon = item.icon || ShoppingCart;
            return (
              <div
                key={item.id || idx}
                className="flex items-center justify-between gap-2 py-1 border-b border-gray-100 last:border-b-0"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div
                    className={`w-7 h-7 rounded-lg ${item.iconBox || 'bg-[#16a34a]'} text-white flex items-center justify-center shrink-0`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-black leading-tight truncate">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-black/80 leading-tight truncate">
                      {item.time}
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-bold text-black tabular-nums whitespace-nowrap shrink-0">
                  {item.amountText}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { getSales } from '../../api/salesApi';
import {
  CheckCircle2,
  Clock,
  Wallet,
  PieChart,
  RefreshCw,
} from 'lucide-react';

const toNum = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};

const round2 = (v) => Number(toNum(v, 0).toFixed(2));

const fmtMoney = (v) =>
  `$${toNum(v, 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const resolveSaleMetrics = (row) => {
  const qty = Math.max(0, toNum(row?.quantity, 0));
  const unitPrice = Math.max(0, toNum(row?.unitPrice, 0));
  const unitType = String(row?.unitType || row?.unit || 'pcs').toLowerCase();
  const fallbackTotal = round2(unitType === 'box' ? unitPrice : qty * unitPrice);

  const required = Math.max(
    0,
    toNum(row?.required ?? row?.amount ?? row?.totalAmount ?? fallbackTotal, 0)
  );
  const rawStatus = String(row?.status || row?.paymentStatus || 'Paid');
  const rawPaid =
    row?.amountPaid ?? row?.paid ?? row?.paidAmount ?? row?.amount_paid;

  let paid = 0;
  if (rawPaid !== undefined && rawPaid !== null && rawPaid !== '') {
    paid = Math.max(0, Math.min(required, round2(rawPaid)));
  } else if (rawStatus === 'Paid') {
    paid = required;
  } else if (rawStatus === 'Pending' || rawStatus === 'Cancelled') {
    paid = 0;
  }

  const remaining =
    row?.remaining !== undefined && row?.remaining !== null && row?.remaining !== ''
      ? Math.max(0, round2(row.remaining))
      : Math.max(0, round2(required - paid));

  let status = rawStatus;
  if (rawStatus !== 'Cancelled' && required > 0) {
    if (paid >= required) status = 'Paid';
    else if (paid > 0) status = 'Partial';
    else status = rawStatus === 'Overdue' ? 'Overdue' : 'Pending';
  }

  return { required, paid, remaining, status };
};

const CARD_THEMES = {
  emerald: {
    iconBg: 'bg-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700',
    bar: 'bg-emerald-500',
    track: 'bg-emerald-100',
    border: 'border-emerald-100/80',
  },
  amber: {
    iconBg: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-700',
    bar: 'bg-amber-500',
    track: 'bg-amber-100',
    border: 'border-amber-100/80',
  },
  rose: {
    iconBg: 'bg-rose-600',
    badge: 'bg-rose-50 text-rose-700',
    bar: 'bg-rose-500',
    track: 'bg-rose-100',
    border: 'border-rose-100/80',
  },
  blue: {
    iconBg: 'bg-blue-600',
    badge: 'bg-blue-50 text-blue-700',
    bar: 'bg-blue-600',
    track: 'bg-blue-100',
    border: 'border-blue-100/80',
  },
};

export default function SalesSummaryCards({
  dateRange = '1-Dec-2026 → 30-Dec-2026',
  refreshKey = 0,
  salesData = null,
}) {
  const [rows, setRows] = useState([]);
  const [apiStats, setApiStats] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadSalesSummary = useCallback(async () => {
    if (Array.isArray(salesData)) {
      setRows(salesData);
      return;
    }

    setLoading(true);
    try {
      const res = await getSales();
      const list = Array.isArray(res?.data) ? res.data : [];
      setRows(list);
      setApiStats(res?.stats || null);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [salesData]);

  useEffect(() => {
    loadSalesSummary();
  }, [loadSalesSummary, refreshKey]);

  const summary = useMemo(() => {
    const activeRows = rows.filter(
      (r) => String(r?.status || r?.paymentStatus || '') !== 'Cancelled'
    );

    const computedTotal = activeRows.reduce(
      (sum, r) => sum + resolveSaleMetrics(r).required,
      0
    );

    const computedPaid = activeRows.reduce(
      (sum, r) => sum + resolveSaleMetrics(r).paid,
      0
    );

    const computedRemaining = activeRows.reduce(
      (sum, r) => sum + resolveSaleMetrics(r).remaining,
      0
    );

    const computedPending = activeRows.reduce((sum, r) => {
      const m = resolveSaleMetrics(r);
      return m.status === 'Pending' ? sum + m.required : sum;
    }, 0);

    const computedPartial = activeRows.reduce((sum, r) => {
      const m = resolveSaleMetrics(r);
      return m.status === 'Partial' ? sum + m.paid : sum;
    }, 0);

    const totalPaid =
      apiStats?.totalPaid !== undefined && !Array.isArray(salesData)
        ? toNum(apiStats.totalPaid, computedPaid)
        : computedPaid;

    const totalRemaining =
      apiStats?.totalRemaining !== undefined && !Array.isArray(salesData)
        ? toNum(apiStats.totalRemaining, computedRemaining)
        : computedRemaining;

    const baseTotal = Math.max(1, computedTotal || totalPaid + totalRemaining);

    const pct = (val) =>
      Math.max(0, Math.min(100, Math.round((toNum(val) / baseTotal) * 100)));

    return {
      totalPaid,
      totalPending: computedPending,
      totalRemaining,
      totalPartial: computedPartial,
      paidPct: pct(totalPaid),
      pendingPct: pct(computedPending),
      remainingPct: pct(totalRemaining),
      partialPct: pct(computedPartial),
    };
  }, [rows, apiStats, salesData]);

  const cards = [
    {
      key: 'paid',
      title: 'Total Paid',
      value: fmtMoney(summary.totalPaid),
      badge: `${summary.paidPct}% paid`,
      progress: summary.paidPct,
      subtitle: 'Completed payments',
      icon: CheckCircle2,
      theme: CARD_THEMES.emerald,
    },
    {
      key: 'pending',
      title: 'Total Pending',
      value: fmtMoney(summary.totalPending),
      badge: `${summary.pendingPct}% pending`,
      progress: summary.pendingPct,
      subtitle: 'Unpaid invoices',
      icon: Clock,
      theme: CARD_THEMES.amber,
    },
    {
      key: 'remaining',
      title: 'Total Remaining',
      value: fmtMoney(summary.totalRemaining),
      badge: `${summary.remainingPct}% due`,
      progress: summary.remainingPct,
      subtitle: 'Balance still owed',
      icon: Wallet,
      theme: CARD_THEMES.rose,
    },
    {
      key: 'partial',
      title: 'Total Partial',
      value: fmtMoney(summary.totalPartial),
      badge: `${summary.partialPct}% partial`,
      progress: summary.partialPct,
      subtitle: 'Partially collected',
      icon: PieChart,
      theme: CARD_THEMES.blue,
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
          Sales Payment Overview
        </h2>
        <button
          type="button"
          onClick={loadSalesSummary}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sync
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const t = card.theme;

          return (
            <div
              key={card.key}
              className={`bg-white rounded-2xl border ${t.border} p-5 shadow-sm flex flex-col justify-between gap-4`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl ${t.iconBg} text-white flex items-center justify-center shrink-0 shadow-sm`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500 truncate">
                      {card.title}
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                      {loading ? '...' : card.value}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${t.badge}`}
                >
                  {card.badge}
                </span>
              </div>

              <div className="space-y-2">
                <div className={`w-full h-1.5 rounded-full ${t.track} overflow-hidden`}>
                  <div
                    className={`h-full rounded-full ${t.bar} transition-all duration-300`}
                    style={{ width: `${card.progress}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="truncate">{card.subtitle}</span>
                  <span className="whitespace-nowrap">{dateRange}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
import React from "react";
import { RotateCcw, Users, Truck, CheckCircle2 } from "lucide-react";

const toQty = (item) => {
  const val =
    item?.qty ??
    item?.quantity ??
    item?.returnQty ??
    item?.returnedQty ??
    item?.totalQty ??
    0;
  const num = Number(String(val).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(num) ? Math.abs(num) : 0;
};

const normalizeStatus = (item) =>
  String(
    item?.status ?? item?.returnStatus ?? item?.approvalStatus ?? ""
  )
    .trim()
    .toLowerCase();

const pickQty = (fromProps, computedVal) => {
  if (Array.isArray(computedVal)) return computedVal;
  if (typeof fromProps === "number" && Number.isFinite(fromProps) && fromProps > 0) {
    return fromProps;
  }
  return computedVal ?? 0;
};

export default function ReturnsCard({
  stats = {},
  returnsCount = 0,
  returns = [],
}) {
  const list = Array.isArray(returns) ? returns : [];

  const computed = list.reduce(
    (acc, item) => {
      const qty = toQty(item);
      const status = normalizeStatus(item);
      acc.totalQty += qty;

      if (status === "approved") acc.approvedQty += qty;
      else if (status === "cancelled" || status === "canceled") acc.cancelledQty += qty;
      else if (status === "pending") acc.pendingQty += qty;

      return acc;
    },
    { totalQty: 0, approvedQty: 0, cancelledQty: 0, pendingQty: 0 }
  );

  const hasListData = list.length > 0;

  const total = stats.total ?? (hasListData ? list.length : returnsCount);
  const customer =
    stats.customer ??
    list.filter((r) => String(r?.type || "").toLowerCase() === "customer").length;
  const supplier =
    stats.supplier ??
    list.filter((r) => String(r?.type || "").toLowerCase() === "supplier").length;

  const approvedQty = hasListData
    ? computed.approvedQty
    : pickQty(stats.approvedQty ?? stats.approvedAvocadoQty, 0);

  const cancelledQty = hasListData
    ? computed.cancelledQty
    : pickQty(stats.cancelledQty ?? stats.cancelledAvocadoQty, 0);

  const pendingQty = hasListData
    ? computed.pendingQty
    : pickQty(stats.pendingQty ?? stats.pendingAvocadoQty, 0);

  const totalQty = hasListData
    ? computed.totalQty
    : pickQty(stats.totalQty, approvedQty + cancelledQty + pendingQty);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#2563eb] text-white flex items-center justify-center shrink-0">
          <RotateCcw className="w-6 h-6" strokeWidth={2.2} />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500">Total Returns</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {total}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#16a34a] text-white flex items-center justify-center shrink-0">
          <Users className="w-6 h-6" strokeWidth={2.2} />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Customer Returns
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {customer}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-[#f59e0b] text-white flex items-center justify-center shrink-0">
          <Truck className="w-6 h-6" strokeWidth={2.2} />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Supplier Returns
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {supplier}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Avocado Returned Qty
              </p>
              <p className="text-xl font-extrabold text-slate-900 mt-0.5">
                {totalQty.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
          <div className="rounded-xl bg-emerald-50 px-2 py-1.5">
            <p className="text-[10px] font-bold text-emerald-700">Approved</p>
            <p className="text-sm font-extrabold text-emerald-900">
              {approvedQty.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bg-rose-50 px-2 py-1.5">
            <p className="text-[10px] font-bold text-rose-700">Cancelled</p>
            <p className="text-sm font-extrabold text-rose-900">
              {cancelledQty.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50 px-2 py-1.5">
            <p className="text-[10px] font-bold text-amber-700">Pending</p>
            <p className="text-sm font-extrabold text-amber-900">
              {pendingQty.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
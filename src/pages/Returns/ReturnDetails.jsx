import React from "react";
import { X } from "lucide-react";

const getProductCondition = (item) =>
  item?.productCondition ??
  item?.condition ??
  item?.itemCondition ??
  item?.statusCondition ??
  "-";

const getReturnReason = (item) =>
  item?.returnReason ??
  item?.return_reason ??
  item?.reason ??
  "-";

export default function ReturnDetails({
  item,
  onClose,
  onEdit,
  onDelete,
  deleting = false,
}) {
  if (!item) return null;

  const productCondition = getProductCondition(item);
  const returnReason = getReturnReason(item);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl border border-slate-100">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Return Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">{item.returnNo}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 text-sm border-t border-b border-slate-100 py-4">
          <div className="flex justify-between">
            <span className="text-slate-500">Type:</span>
            <span className="font-semibold">{item.type}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Product:</span>
            <span className="font-semibold">{item.product}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Qty:</span>
            <span className="font-bold">{item.qty}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Date:</span>
            <span>{item.date || item.createdDate || "-"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Status:</span>
            <span className="font-semibold">{item.status}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Product Condition:</span>
            <span className="text-right font-semibold text-emerald-700">
              {productCondition || "-"}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Return Reason:</span>
            <span className="text-right font-medium text-slate-800">
              {returnReason || "-"}
            </span>
          </div>
          {item.reason && item.reason !== returnReason && (
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Reason:</span>
              <span className="text-right font-medium text-slate-800">
                {item.reason}
              </span>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <span className="text-slate-500">Note:</span>
            <span className="text-right text-slate-700">
              {item.note || "-"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={() => onEdit?.(item)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563eb] hover:bg-[#1d4ed8] text-white cursor-pointer"
          >
            Update
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onDelete?.(item)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-60 text-white cursor-pointer"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
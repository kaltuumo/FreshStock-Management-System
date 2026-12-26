import React from "react";
import { X, Printer } from "lucide-react";

export default function AdjustmentDetails({ item, onClose }) {
  if (!item) return null;

  const qtyNum = Number(item.qty ?? 0);
  const typeLabel = item.type || (qtyNum >= 0 ? "Increase" : "Decrease");
  const isIncrease = typeLabel === "Increase";
  const formattedQty = qtyNum > 0 ? `+${qtyNum}` : String(qtyNum);

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-adjustment,
          #printable-adjustment * {
            visibility: visible;
          }
          #printable-adjustment {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            max-width: 100% !important;
            padding: 32px !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div
        id="printable-adjustment"
        className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl border border-slate-100"
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Adjustment Details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              FreshStock • Stock Adjustment Receipt
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-700 cursor-pointer no-print"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 text-sm border-t border-b border-slate-100 py-4">
          <div className="flex justify-between">
            <span className="text-slate-500">Product:</span>
            <span className="font-semibold text-slate-900">
              {item.product || "-"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Type:</span>
            <span className="font-semibold">{typeLabel}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Qty:</span>
            <span
              className={`font-bold ${
                isIncrease ? "text-[#16a34a]" : "text-[#ef4444]"
              }`}
            >
              {formattedQty}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Reason:</span>
            <span>{item.reason || "-"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Date:</span>
            <span>
              {item.date || item.createdDate || "-"}
              {item.createdTime ? ` • ${item.createdTime}` : ""}
            </span>
          </div>
          {item.note && (
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Note:</span>
              <span className="text-right">{item.note}</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-4 no-print">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-950 text-white cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
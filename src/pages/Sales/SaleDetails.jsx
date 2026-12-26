import React from "react";
import { X, Printer, Download } from "lucide-react";

export default function SaleDetails({ sale, onClose, onDownload, onPrint }) {
  if (!sale) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 no-print">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">
            Invoice {sale.invoice}
          </h3>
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
            <span className="text-slate-500">Customer:</span>
            <span className="font-semibold">{sale.customer}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Date:</span>
            <span>{sale.date || sale.createdDate || "-"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Method:</span>
            <span>{sale.method}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Items:</span>
            <span>{sale.items}</span>
          </div>
          {sale.note && (
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Note:</span>
              <span className="text-right">{sale.note}</span>
            </div>
          )}
          <div className="flex justify-between text-base pt-1">
            <span className="font-semibold text-slate-700">Amount:</span>
            <span className="font-extrabold text-[#16a34a]">
              ${Number(sale.amount || 0).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          {onPrint && (
            <button
              type="button"
              onClick={() => onPrint(sale)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-950 text-white cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          )}
          <button
            type="button"
            onClick={() => onDownload(sale)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[#16a34a] text-white cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Excel
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 text-slate-700 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
import React from 'react';
import { Package, Tag, CheckCircle, X } from 'lucide-react';
import { getRowDate, getRowTime, toNum } from './stockOutHelpers';

export default function StockOutDetailsModal({ row, onClose }) {
  if (!row) return null;

  const infoRows = [
    { label: 'Item Name', value: row.itemName || '-' },
    { label: 'Item Code', value: row.itemCode || '-' },
    { label: 'Quantity', value: `${toNum(row.quantity).toLocaleString()} ${row.unit || 'pcs'}` },
    { label: 'Unit', value: row.unit || 'pcs' },
    { label: 'Date', value: getRowDate(row) },
    { label: 'Time', value: getRowTime(row) },
  ];

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0b1f3a] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-white" />
            <h3 className="font-bold text-lg">Stock Out Details</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#f4f7fb]">
          {/* Product Information */}
          <div className="md:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="bg-blue-50 px-4 py-2.5 flex items-center gap-2 border-b border-blue-100">
              <Package className="w-4 h-4 text-blue-600" />
              <h4 className="font-bold text-slate-900 text-sm">Product Information</h4>
            </div>

            <div className="p-4 flex flex-col sm:flex-row items-center gap-4">
              <div className="w-28 h-28 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 text-6xl select-none">
                🥑
              </div>

              <div className="flex-1 w-full space-y-2 text-sm">
                {infoRows.map((item) => (
                  <div key={item.label} className="grid grid-cols-12 gap-2">
                    <span className="col-span-5 font-bold text-slate-800">{item.label}</span>
                    <span className="col-span-7 text-slate-700 font-medium">: {item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Reason & Notes */}
          <div className="md:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
            <div>
              <div className="bg-emerald-50 px-4 py-2.5 flex items-center gap-2 border-b border-emerald-100">
                <Tag className="w-4 h-4 text-emerald-600" />
                <h4 className="font-bold text-slate-900 text-sm">Reason & Notes</h4>
              </div>

              <div className="p-4 space-y-3 text-sm">
                <div className="grid grid-cols-12 gap-2">
                  <span className="col-span-4 font-bold text-slate-800">Reason</span>
                  <span className="col-span-8 text-slate-700 font-medium">: {row.reason || 'Other'}</span>
                </div>
                <div className="grid grid-cols-12 gap-2">
                  <span className="col-span-4 font-bold text-slate-800">Note</span>
                  <span className="col-span-8 text-slate-700 font-medium">: {row.note || '-'}</span>
                </div>
              </div>
            </div>

            <div className="p-4 pt-0">
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 flex items-center gap-3">
                <CheckCircle className="w-7 h-7 text-emerald-600 shrink-0" />
                <p className="text-xs font-bold text-emerald-800 leading-snug">
                  Stock Out record has been successfully recorded.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#f4f7fb] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm font-bold"
          >
            <X className="w-4 h-4" />
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
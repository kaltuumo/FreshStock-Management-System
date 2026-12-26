import React from "react";
import { RotateCcw, Users, Truck } from "lucide-react";

export default function ReturnsCard({ stats = {}, returnsCount = 0 }) {
  const total = stats.total ?? returnsCount;
  const customer = stats.customer ?? 0;
  const supplier = stats.supplier ?? 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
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
    </div>
  );
}
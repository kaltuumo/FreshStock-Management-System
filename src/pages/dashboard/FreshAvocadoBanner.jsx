import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function FreshAvocadoBanner({ onAction }) {
  return (
    <div className="rounded-2xl overflow-hidden bg-gradient-to-r from-[#1f4d2b] via-[#0e3f20] to-[#082c15] text-white shadow-sm flex flex-col sm:flex-row items-center justify-between relative min-h-[190px] h-full">
      <div className="w-full sm:w-2/5 h-44 sm:h-full">
        <img
          src="https://images.unsplash.com/photo-1519162808019-7de1683fa2ad?auto=format&fit=crop&w=600&q=80"
          alt="Fresh Avocado"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="p-6 flex-1 flex flex-col items-start sm:items-end text-left sm:text-right">
        <h3 className="text-3xl font-extrabold tracking-tight">Fresh Avocado</h3>
        <p className="text-sm text-green-100/90 mt-1 mb-4">
          Healthy Business, Happy Customers!
        </p>
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-semibold px-5 py-2.5 rounded-full transition shadow-md cursor-pointer"
        >
          <span>Grow Your Business</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
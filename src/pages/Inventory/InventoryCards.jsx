import React, { useCallback, useEffect, useState } from 'react';
import { Package, Check, ArrowUpRight, RefreshCw } from 'lucide-react';
import { getInventoryStats } from '../../api/inventoryApi';

export default function InventoryCards({
  totalStock: propTotalStock,
  totalStockOut: propTotalStockOut,
  availableStock: propAvailableStock,
  loading: propLoading,
  onStatsLoaded,
  imageSrc = 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=800&q=80',
  imageAlt = 'Fresh Avocados',
  unitLabel = 'Xabo',
}) {
  const hasExternalStats =
    propTotalStock !== undefined &&
    propTotalStockOut !== undefined &&
    propAvailableStock !== undefined;

  const [stats, setStats] = useState({
    totalStock: 0,
    totalStockOut: 0,
    availableStock: 0,
  });
  const [loading, setLoading] = useState(!hasExternalStats);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getInventoryStats();
      const inQty = Number(data.totalStock) || 0;
      const outQty = Number(data.totalStockOut) || 0;
      const currentQty =
        data.availableStock !== undefined
          ? Number(data.availableStock)
          : Math.max(inQty - outQty, 0);

      setStats({
        totalStock: inQty,
        totalStockOut: outQty,
        availableStock: currentQty,
      });
      if (data.error) setError(data.error);
      onStatsLoaded?.({
        ...data,
        totalStock: inQty,
        totalStockOut: outQty,
        availableStock: currentQty,
      });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Waa la waayay xogta database-ka.'
      );
    } finally {
      setLoading(false);
    }
  }, [onStatsLoaded]);

  useEffect(() => {
    if (!hasExternalStats) {
      loadStats();
    }
  }, [hasExternalStats, loadStats]);

  const isLoading = hasExternalStats ? Boolean(propLoading) : loading;
  const totalStock = hasExternalStats ? propTotalStock : stats.totalStock;
  const totalStockOut = hasExternalStats
    ? propTotalStockOut
    : stats.totalStockOut;
  const availableStock = hasExternalStats
    ? propAvailableStock
    : stats.availableStock;

  return (
    <div className="mb-6">
      {!hasExternalStats && error && (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs sm:text-sm text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadStats}
            className="inline-flex items-center gap-1 font-semibold underline cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4">
          <div className="rounded-2xl overflow-hidden border border-gray-200/80 bg-[#f4f7f5] h-64 lg:h-full min-h-[240px]">
            <img
              src={imageSrc}
              alt={imageAlt}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Stock In (Total Stock) */}
          <div className="bg-[#e8f8ee] border border-[#cdeed9] rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-[#16a34a] text-white flex items-center justify-center mb-3 shadow-sm">
              <Package className="w-6 h-6" strokeWidth={2.2} />
            </div>
            <p className="text-sm font-bold text-gray-800">Stock In</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">
              {isLoading ? '...' : Number(totalStock).toLocaleString()}
            </p>
            <span className="text-xs text-gray-600 mt-1">
              {unitLabel} (Soo galay)
            </span>
          </div>

          {/* Stock Out (Wixii baxay) */}
          <div className="bg-[#fff1f2] border border-[#fecdd3] rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-[#e11d48] text-white flex items-center justify-center mb-3 shadow-sm">
              <ArrowUpRight className="w-6 h-6" strokeWidth={2.4} />
            </div>
            <p className="text-sm font-bold text-gray-800">Stock Out</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">
              {isLoading ? '...' : Number(totalStockOut).toLocaleString()}
            </p>
            <span className="text-xs text-gray-600 mt-1">
              {unitLabel} (Baxay)
            </span>
          </div>

          {/* Available / Current (Inta hadda taalla) */}
          <div className="bg-[#eaf3ff] border border-[#d2e5ff] rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="w-12 h-12 rounded-full bg-[#2563eb] text-white flex items-center justify-center mb-3 shadow-sm">
              <Check className="w-6 h-6" strokeWidth={2.6} />
            </div>
            <p className="text-sm font-bold text-gray-800">Current Stock</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">
              {isLoading ? '...' : Number(availableStock).toLocaleString()}
            </p>
            <span className="text-xs text-gray-600 mt-1">
              {unitLabel} (Available)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
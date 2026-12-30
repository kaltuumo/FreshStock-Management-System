export const STOCK_OUT_REASONS = [
  'Sale',
  'Damage',
  'Expired',
  'Return',
  'Other',
];

export const STOCK_OUT_STATUSES = ['Done', 'Pending'];

export const EMPTY_FORM = {
  itemName: '',
  itemCode: '',
  reason: 'Other',
  quantity: '',
  unit: 'pcs',
  status: 'Done',
  note: '',
};

export const toNum = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

export const extractList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.result)) return response.result;
  if (Array.isArray(response?.stockOuts)) return response.stockOuts;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.result)) return response.data.result;
  if (Array.isArray(response?.result?.data)) return response.result.data;
  return [];
};

export const getRowDate = (row) =>
  row?.createdDate || row?.date || (row?.createdAt ? String(row.createdAt).slice(0, 10) : '-');

export const getRowTime = (row) => {
  if (row?.createdTime) return row.createdTime;
  if (row?.time) return row.time;
  if (row?.createdAt) {
    const d = new Date(row.createdAt);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }
  }
  return '-';
};

export const normalizeStatus = (row) => {
  const raw = String(row?.status || '').trim().toLowerCase();
  if (raw === 'pending') return 'Pending';
  return 'Done';
};

export const getStatusStyle = (status) => {
  if (status === 'Pending') {
    return 'bg-amber-100 text-amber-700 border-amber-200';
  }
  return 'bg-emerald-100 text-emerald-700 border-emerald-200';
};

export const computeStats = (list) => {
  let totalQuantity = 0;
  const reasonsSet = new Set();
  let latestDate = '-';

  list.forEach((row) => {
    totalQuantity += toNum(row?.quantity);
    if (row?.reason) reasonsSet.add(String(row.reason).trim());
    const d = getRowDate(row);
    if (d !== '-' && (latestDate === '-' || d > latestDate)) {
      latestDate = d;
    }
  });

  return {
    totalQuantity,
    totalRecords: list.length,
    reasonsCount: reasonsSet.size,
    latestDate,
  };
};
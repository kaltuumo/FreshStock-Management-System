
const BASE_URL =
  'https://fresh-stock-management-system-api.vercel.app/api/stockout';

const request = async (method, path, body) => {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.message || `HTTP ${res.status}`);
  }

  return data;
};

export const getStockOut = (path = '/all-stockout') =>
  request('GET', path);

export const postStockOut = (body, path = '/create-stockout') =>
  request('POST', path, body);

export const putStockOut = (body, path) =>
  request('PUT', path, body);

export const deleteStockOut = (path) =>
  request('DELETE', path);


const BASE_URL =
  'https://fresh-stock-management-system-api.vercel.app/api/stockin';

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

export const getStockIn = (path = '/all-stockin') =>
  request('GET', path);

export const postStockIn = (body, path = '/create-stockin') =>
  request('POST', path, body);

export const putStockIn = (body, path = '/update-stockin') =>
  request('PUT', path, body);

export const deleteStockIn = (path) =>
  request('DELETE', path);

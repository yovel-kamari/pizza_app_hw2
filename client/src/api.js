// Thin wrapper around the server REST API.
// All requests go to the Express server (the source of truth).

const BASE_URL = 'http://localhost:3001/api';

// Performs a request and returns the parsed JSON body.
// On a non-2xx response it throws an Error carrying the server message + status,
// so the UI can show a clear message (e.g. an illegal status transition).
async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status}).`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}

export function getMenu() {
  return request('/menu');
}

export function createOrder(order) {
  return request('/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  });
}

export function getOrder(id) {
  return request(`/orders/${encodeURIComponent(id)}`);
}

export function getOrdersByStatus(status) {
  return request(`/orders?status=${encodeURIComponent(status)}`);
}

export function updateOrderStatus(id, status) {
  return request(`/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

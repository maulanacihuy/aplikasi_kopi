const TOKEN_KEY = 'ave_coffee_token';
const USER_KEY = 'ave_coffee_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatRp(amount, uppercase = false) {
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString('id-ID');
  return uppercase ? `RP.${formatted}` : `Rp.${formatted}`;
}

export function showToast(message, isError = false) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${isError ? 'toast--error' : ''}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      clearSession();
    }
    throw new Error(data.error || `Request gagal (${res.status})`);
  }
  return data;
}

export const api = {
  auth: {
    register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    adminLogin: (payload) => request('/auth/admin/login', { method: 'POST', body: JSON.stringify(payload) }),
    me: () => request('/auth/me')
  },
  products: {
    list: () => request('/products'),
    create: (payload) => request('/products', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
    remove: (id) => request(`/products/${id}`, { method: 'DELETE' })
  },
  cart: {
    get: () => request('/cart'),
    addItem: (productId, quantity = 1) =>
      request('/cart/items', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
    setQuantity: (productId, quantity) =>
      request(`/cart/items/${productId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
    removeItem: (productId) => request(`/cart/items/${productId}`, { method: 'DELETE' })
  },
  orders: {
    checkout: (payload) => request('/orders/checkout', { method: 'POST', body: JSON.stringify(payload) }),
    listAll: () => request('/orders'),
    listMine: () => request('/orders/my'),
    getById: (id) => request(`/orders/${id}`),
    updateStatus: (id, order_status) =>
      request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ order_status }) })
  },
  reviews: {
    list: () => request('/reviews'),
    create: (payload) => request('/reviews', { method: 'POST', body: JSON.stringify(payload) })
  }
};

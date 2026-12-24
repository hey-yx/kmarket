import type { AppConfig, ClonePreset, Order, PaymentChannel, Product, Stats } from '../types';

export const APP_BASE = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${APP_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(url), {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `请求失败（${res.status}）`);
  }
  return data as T;
}

export const api = {
  getConfig: () => request<AppConfig>('/api/config'),
  getAdminSession: () => request<{ configured: boolean; authenticated: boolean }>('/api/admin/session'),
  adminLogin: (passcode: string) =>
    request<{ ok: boolean; authenticated: boolean }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  adminLogout: () => request<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }),
  lookupOrders: (q: string) =>
    request<{ items: Order[] }>(`/api/orders/lookup?q=${encodeURIComponent(q.trim())}`),
  getStats: () => request<Stats>('/api/stats'),
  getPresets: () => request<{ items: ClonePreset[] }>('/api/presets'),
  listProducts: (params: { category?: string; delivery?: string; q?: string; includeAll?: boolean } = {}) => {
    const sp = new URLSearchParams();
    if (params.category && params.category !== '全部') sp.set('category', params.category);
    if (params.delivery && params.delivery !== '全部') sp.set('delivery', params.delivery);
    if (params.q?.trim()) sp.set('q', params.q.trim());
    if (params.includeAll) sp.set('includeAll', '1');
    const qs = sp.toString();
    return request<{ items: Product[] }>(`/api/products${qs ? `?${qs}` : ''}`);
  },
  createProduct: (payload: {
    title: string;
    subtitle: string;
    category: string;
    delivery_type: string;
    price: number;
    original_price: number;
    version: string;
  }) => request<{ item: Product }>('/api/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id: string, payload: Partial<Product>) =>
    request<{ item: Product }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: string) =>
    request<{ ok: boolean }>(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clonePreset: (key: string) =>
    request<{ item: Product; existed: boolean }>('/api/products/clone-preset', {
      method: 'POST',
      body: JSON.stringify({ key }),
    }),
  listOrders: (params: { status?: string; q?: string } = {}) => {
    const sp = new URLSearchParams();
    if (params.status && params.status !== 'all') sp.set('status', params.status);
    if (params.q?.trim()) sp.set('q', params.q.trim());
    const qs = sp.toString();
    return request<{ items: Order[] }>(`/api/orders${qs ? `?${qs}` : ''}`);
  },
  createOrder: (payload: {
    product_id: string;
    contact: string;
    payment_channel: PaymentChannel;
  }) =>
    request<{ item: Order; mode: 'zhifufm' | 'local_demo' }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getOrderStatus: (id: string) =>
    request<{ item: Order }>(`/api/orders/${encodeURIComponent(id)}/status`),
  payOrderDemo: (id: string) =>
    request<{ item: Order }>(`/api/orders/${encodeURIComponent(id)}/pay`, { method: 'POST' }),
  refundOrder: (id: string) =>
    request<{ item: Order }>(`/api/orders/${encodeURIComponent(id)}/refund`, { method: 'POST' }),
  rotateKey: (id: string) =>
    request<{ item: Order }>(`/api/orders/${encodeURIComponent(id)}/rotate-key`, { method: 'POST' }),
};

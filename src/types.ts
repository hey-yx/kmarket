export type Category = '全部' | '商业系统' | 'AI 模块' | '沟通客服' | '插件工具';
export type DeliveryType = '全部' | '小程序+源码' | '服务端插件' | '桌面端源码';
export type PaymentChannel = 'wxpay' | 'alipay' | 'unionpay';
export type OrderStatus = 'pending' | 'paid' | 'refunded';
export type ViewKey = 'catalog' | 'orders' | 'admin';

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: Exclude<Category, '全部'>;
  delivery_type: Exclude<DeliveryType, '全部'>;
  price: number;
  original_price: number;
  sold_count: number;
  version: string;
  updated_at: string;
  status: 'on_sale' | 'draft' | 'archived';
  tech_stack: string[];
  platforms: string[];
  bonus_modules: string[];
  features: string[];
  repo_tree: string;
  deploy_cmd: string;
  repo_url: string;
  demo_url: string;
  source_ref: string;
  cover_url?: string;
  gallery?: string[];
  is_featured: boolean;
}

export interface Order {
  id: string;
  product_id: string;
  product_title: string;
  edition: string;
  edition_label: string;
  amount: number;
  buyer_name: string;
  buyer_email: string;
  payment_channel: PaymentChannel | string;
  status: OrderStatus;
  license_key: string;
  pay_url?: string;
  platform_order_id?: string;
  created_at: string;
  paid_at: string;
}

export interface ClonePreset {
  key: string;
  title: string;
  subtitle: string;
  category: Exclude<Category, '全部'>;
  delivery_type: Exclude<DeliveryType, '全部'>;
  price: number;
  original_price: number;
  version: string;
  tech_stack: string[];
  platforms: string[];
  source_ref: string;
}

export interface Stats {
  totalProducts: number;
  onSaleProducts: number;
  totalSold: number;
  totalOrders: number;
  paidOrders: number;
  pendingOrders: number;
  paidRevenue: number;
  zhifuConfigured?: boolean;
}

export interface AppConfig {
  zhifuConfigured: boolean;
  channels: { key: PaymentChannel; label: string }[];
}

export function formatMoney(amount: number): string {
  return `¥${amount.toLocaleString('zh-CN')}`;
}

export function formatCompactTime(stamp: string): string {
  if (!stamp) return '—';
  return stamp.length >= 16 ? stamp.slice(5, 16) : stamp;
}

export function channelLabel(channel: string): string {
  if (channel === 'alipay') return '支付宝';
  if (channel === 'unionpay') return '银联云闪付';
  return '微信支付';
}

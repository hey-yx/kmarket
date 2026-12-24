import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, apiUrl } from '../lib/api';
import { channelLabel, formatMoney, type Order, type PaymentChannel, type Product } from '../types';
import { CopyButton, SuccessCheckSvg } from './Icons';
import { ProductCoverImage } from './ProductVisual';

const CHANNELS: { key: PaymentChannel; label: string }[] = [
  { key: 'wxpay', label: '微信支付' },
  { key: 'alipay', label: '支付宝' },
  { key: 'unionpay', label: '银联云闪付' },
];

export function ProductDetailPage({
  product,
  related,
  zhifuConfigured,
  onBack,
  onGoOrders,
  onSelectProduct,
  onOrderUpdated,
  onNotify,
}: {
  product: Product;
  related: Product[];
  zhifuConfigured: boolean;
  onBack: () => void;
  onGoOrders: () => void;
  onSelectProduct: (p: Product) => void;
  onOrderUpdated: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const images = useMemo(() => {
    const list: string[] = [];
    if (product.cover_url) list.push(apiUrl(product.cover_url));
    if (Array.isArray(product.gallery)) {
      for (const g of product.gallery) {
        if (g) {
          const resolved = apiUrl(g);
          if (!list.includes(resolved)) list.push(resolved);
        }
      }
    }
    return list;
  }, [product]);

  const [imgIdx, setImgIdx] = useState(0);
  const [showTree, setShowTree] = useState(false);
  const [contact, setContact] = useState(() => window.localStorage.getItem('coolmart:contact') || '');
  const [channel, setChannel] = useState<PaymentChannel>('wxpay');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [mode, setMode] = useState<'zhifufm' | 'local_demo' | null>(null);

  useEffect(() => {
    setImgIdx(0);
    setOrder(null);
    setMode(null);
    setError('');
    setShowTree(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  useEffect(() => {
    if (!order || order.status !== 'pending' || mode !== 'zhifufm') return;
    const timer = window.setInterval(async () => {
      try {
        const res = await api.getOrderStatus(order.id);
        if (res.item.status === 'paid') {
          setOrder(res.item);
          onOrderUpdated();
          onNotify('支付成功，卡密已自动签发', 'ok');
        }
      } catch {
        // ignore transient poll errors
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [order, mode, onOrderUpdated, onNotify]);

  const triggerError = (msg: string) => {
    setError(msg);
    setShake(true);
    window.setTimeout(() => setShake(false), 320);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = contact.trim();
    if (trimmed.length < 3) {
      triggerError('请填写联系方式（邮箱 / 微信号 / 手机号）用于发货与查单');
      return;
    }
    window.localStorage.setItem('coolmart:contact', trimmed);
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        product_id: product.id,
        contact: trimmed,
        payment_channel: channel,
      });
      setOrder(res.item);
      setMode(res.mode);
      onOrderUpdated();
      if (res.mode === 'zhifufm' && res.item.pay_url) {
        window.open(res.item.pay_url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      triggerError(err instanceof Error ? err.message : '下单失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoPay = async () => {
    if (!order) return;
    setSubmitting(true);
    try {
      const res = await api.payOrderDemo(order.id);
      setOrder(res.item);
      onOrderUpdated();
      onNotify(`订单 ${res.item.id} 已发货`, 'ok');
    } catch (err) {
      triggerError(err instanceof Error ? err.message : '模拟支付失败');
    } finally {
      setSubmitting(false);
    }
  };

  const activeImg = images[imgIdx] || images[0] || '';

  return (
    <div className="anim-view space-y-4">
      {/* Main white stage card (commerce-detail-stage) */}
      <div className="gf-sheet p-4 sm:p-6 space-y-5">
        {/* Top merchant / breadcrumb strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--gf-divider)]">
          <div className="flex items-center gap-2 text-[13px] text-[var(--gf-ink-muted)]">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 text-[var(--gf-ink)] font-medium hover:text-[var(--gf-orange-hover)] cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>返回市集</span>
            </button>
            <span>/</span>
            <span>{product.category}</span>
            <span>/</span>
            <span className="mono text-[12px]">{product.id}</span>
          </div>
          <span
            className="inline-flex items-center gap-1 text-[12px] px-2.5 py-1 rounded-[10px] font-medium"
            style={{ background: 'var(--gf-trust-bg)', color: 'var(--gf-trust-fg)' }}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>官方收录 · 源码完整交付</span>
          </span>
        </div>

        {/* Two-column stage (45% sticky gallery : 55% decision & checkout) */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
          {/* Left sticky gallery with vertical thumbnails + double-ring active */}
          <div className="lg:sticky lg:top-20 flex flex-col-reverse sm:flex-row gap-3">
            {images.length > 1 && (
              <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto no-scrollbar sm:w-[82px] shrink-0 py-0.5">
                {images.map((src, i) => {
                  const active = i === imgIdx;
                  return (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setImgIdx(i)}
                      aria-label={`预览图 ${i + 1}`}
                      className={`shrink-0 w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-[14px] overflow-hidden bg-[var(--gf-panel)] cursor-pointer transition-opacity ${
                        active ? 'gf-thumb-active opacity-100' : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img src={src} alt={`缩略图 ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="relative flex-1 aspect-[4/3] sm:aspect-[1/1] lg:aspect-[5/4] rounded-[16px] overflow-hidden bg-[var(--gf-panel)]">
              {activeImg ? (
                <img
                  key={activeImg}
                  src={activeImg}
                  alt={product.title}
                  className="w-full h-full object-contain anim-img-fade"
                />
              ) : (
                <ProductCoverImage product={product} hoverZoom={false} roundedClass="rounded-none" />
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="上一张"
                    onClick={() => setImgIdx((i) => (i - 1 + images.length) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 hover:bg-white shadow-md flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                  >
                    <ChevronLeft className="w-5 h-5 text-[var(--gf-ink)]" />
                  </button>
                  <button
                    type="button"
                    aria-label="下一张"
                    onClick={() => setImgIdx((i) => (i + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 hover:bg-white shadow-md flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                  >
                    <ChevronRight className="w-5 h-5 text-[var(--gf-ink)]" />
                  </button>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-[12px] tabular">
                    {imgIdx + 1} / {images.length}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right column: Price, Guarantee, Description, Split CTA */}
          <div className={`space-y-4 min-w-0 ${shake ? 'anim-error-shake' : ''}`}>
            {/* Prominent Goofish price row */}
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <div>
                  <span className="gf-price-sign" style={{ fontSize: 16 }}>¥</span>
                  <span className="gf-price-num" style={{ fontSize: 32 }}>{product.price}</span>
                </div>
                {product.original_price > product.price && (
                  <span className="text-[14px] text-[var(--gf-ink-subtle)] line-through tabular">
                    {formatMoney(product.original_price)}
                  </span>
                )}
              </div>
              <span className="text-[13px] text-[var(--gf-ink-subtle)] tabular">
                {product.sold_count} 人已获取 · {product.version}
              </span>
            </div>

            <h1 className="text-[20px] font-semibold leading-snug text-[var(--gf-ink)] m-0">
              {product.title}
            </h1>

            {/* Service guarantee light card */}
            <div className="rounded-[12px] bg-[var(--gf-panel)] px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[var(--gf-ink-muted)]">
              <span className="text-[var(--gf-guarantee)] font-medium">自动发货</span>
              <span>·</span>
              <span>留联系方式即可提货</span>
              <span>·</span>
              <span>{zhifuConfigured ? '支付FM 担保通道' : '本地演示模式'}</span>
            </div>

            <p className="text-[14.5px] leading-relaxed text-[var(--gf-ink-2)] m-0">
              {product.subtitle}
            </p>

            {/* Collapsible repo tree */}
            <div>
              <button
                type="button"
                onClick={() => setShowTree((v) => !v)}
                className="inline-flex items-center gap-1 text-[13px] font-medium cursor-pointer"
                style={{ color: 'var(--gf-link)' }}
              >
                <span>{showTree ? '收起工程目录与启动命令' : '展开工程目录与启动命令'}</span>
                {showTree ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showTree && (
                <div className="mt-2.5 rounded-[12px] bg-[#1f1f1f] text-[#f5f5f5] overflow-hidden">
                  <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 text-[12px] mono text-[#bdbdbd]">
                    <span className="inline-flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5" />
                      <span>交付清单预览</span>
                    </span>
                    <CopyButton value={product.deploy_cmd} label="复制命令" dark />
                  </div>
                  <pre className="m-0 p-3.5 text-[11.5px] mono leading-relaxed overflow-x-auto no-scrollbar">
                    <code>{product.repo_tree}</code>
                  </pre>
                </div>
              )}
            </div>

            {/* Structured specs (2-col key/value) */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 py-3 border-y border-[var(--gf-divider)] text-[13px]">
              <div>
                <span className="text-[var(--gf-ink-subtle)]">交付形态：</span>
                <span className="text-[var(--gf-ink)] font-medium">{product.delivery_type}</span>
              </div>
              <div>
                <span className="text-[var(--gf-ink-subtle)]">所属分类：</span>
                <span className="text-[var(--gf-ink)] font-medium">{product.category}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[var(--gf-ink-subtle)]">技术栈：</span>
                <span className="text-[var(--gf-ink)] mono text-[12.5px]">{product.tech_stack.join(' / ')}</span>
              </div>
            </div>

            {/* Checkout state */}
            {order?.status === 'paid' ? (
              <div className="rounded-[16px] bg-[var(--gf-panel)] p-5 text-center space-y-3.5">
                <div className="flex justify-center">
                  <SuccessCheckSvg className="w-11 h-11" />
                </div>
                <div className="text-[16px] font-semibold text-[var(--gf-ink)]">支付成功，卡密已发货</div>
                <div className="rounded-[10px] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <code className="mono text-[13.5px] font-semibold text-[var(--gf-ink)] break-all">
                    {order.license_key}
                  </code>
                  <CopyButton value={order.license_key} label="复制" />
                </div>
                <div className="flex items-center justify-center gap-2.5">
                  <a
                    href={apiUrl(`/api/orders/${encodeURIComponent(order.id)}/manifest`)}
                    className="btn-primary no-underline"
                  >
                    <Download className="w-4 h-4" />
                    <span>下载交付清单</span>
                  </a>
                  <button type="button" className="btn-secondary" onClick={onGoOrders}>
                    去查单
                  </button>
                </div>
              </div>
            ) : order?.status === 'pending' ? (
              <div className="rounded-[16px] bg-[var(--gf-panel)] p-4 space-y-3">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[var(--gf-ink-muted)]">订单号</span>
                  <span className="mono text-[var(--gf-ink)]">{order.id}</span>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-[var(--gf-ink-muted)]">联系方式</span>
                  <span className="text-[var(--gf-ink)]">{order.buyer_email}</span>
                </div>
                {mode === 'zhifufm' && order.pay_url ? (
                  <div className="space-y-2.5 text-center pt-1">
                    <div className="flex items-center justify-center gap-2 text-[13px] text-[var(--gf-ink-muted)]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>等待 {channelLabel(order.payment_channel)} 回调确认…</span>
                    </div>
                    <a
                      href={order.pay_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary w-full h-11 no-underline"
                    >
                      <span>打开支付收银台</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn-primary w-full h-11"
                    disabled={submitting}
                    onClick={handleDemoPay}
                  >
                    {submitting ? '发货中…' : `模拟完成支付 ¥${order.amount}`}
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <label className="block">
                  <span className="block text-[13px] font-medium text-[var(--gf-ink)] mb-1.5">
                    联系方式（发货与查单凭证）
                  </span>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="填写邮箱、微信号或手机号"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                  />
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {CHANNELS.map((ch) => {
                    const active = channel === ch.key;
                    return (
                      <button
                        key={ch.key}
                        type="button"
                        onClick={() => setChannel(ch.key)}
                        className={`h-9 rounded-full text-[13px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--gf-yellow)] text-[var(--gf-ink)] font-semibold'
                            : 'bg-[var(--gf-tab-idle)] text-[var(--gf-ink-muted)] hover:bg-[var(--gf-yellow-hover)] hover:text-[var(--gf-ink)]'
                        }`}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>

                {error && (
                  <div className="text-[12.5px] text-[var(--gf-danger)] bg-[var(--gf-danger-bg)] px-3 py-2 rounded-[8px]" role="alert">
                    {error}
                  </div>
                )}

                {/* Signature Goofish split capsule CTA */}
                <div className="grid grid-cols-2 pt-1">
                  <button type="button" onClick={onGoOrders} className="gf-split-left">
                    查单提货
                  </button>
                  <button type="submit" disabled={submitting} className="gf-split-right">
                    {submitting ? '下单中…' : `立即购买 ¥${product.price}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Related products feed (4-col Goofish border-expansion cards) */}
      {related.length > 0 && (
        <section className="gf-sheet p-4 sm:p-6 space-y-4">
          <h2 className="text-[18px] font-semibold text-[var(--gf-ink)] m-0">为你推荐</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            {related.slice(0, 4).map((item) => (
              <article
                key={item.id}
                onClick={() => onSelectProduct(item)}
                className="gf-feed-card"
              >
                <div className="aspect-[4/3] w-full rounded-[16px] overflow-hidden bg-[var(--gf-panel)]">
                  <ProductCoverImage product={item} aspectClass="h-full" roundedClass="rounded-none" />
                </div>
                <div className="px-1.5 pt-2.5 pb-1 space-y-1.5">
                  <h3 className="text-[14.5px] font-medium leading-[1.45] text-[var(--gf-ink)] m-0 line-clamp-2 min-h-[42px]">
                    {item.title}
                  </h3>
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="gf-price-sign">¥</span>
                      <span className="gf-price-num">{item.price}</span>
                    </div>
                    <span className="text-[12px] text-[var(--gf-ink-subtle)] tabular">
                      {item.sold_count}人想要
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

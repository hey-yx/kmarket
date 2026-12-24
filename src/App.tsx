import { ArrowUp, Boxes, KeyRound, Search, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminView } from './components/AdminView';
import { OrdersView } from './components/OrdersView';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ProductCoverImage } from './components/ProductVisual';
import { api } from './lib/api';
import {
  formatMoney,
  type Category,
  type DeliveryType,
  type Product,
} from './types';

const CATEGORIES: Category[] = ['全部', '商业系统', 'AI 模块', '沟通客服', '插件工具'];
const DELIVERIES: DeliveryType[] = ['全部', '小程序+源码', '服务端插件', '桌面端源码'];

const CHANNEL_CARDS: { title: string; sub: string; bg: string; category: Category }[] = [
  { title: '商城与小程序', sub: '多端闭环源码', bg: 'var(--ch-yellow)', category: '商业系统' },
  { title: 'AI 智能体专区', sub: '工作流与知识库', bg: 'var(--ch-mint)', category: 'AI 模块' },
  { title: '即时客服 IM', sub: '单聊群聊与公众号', bg: 'var(--ch-cyan)', category: '沟通客服' },
  { title: '桌面效率插件', sub: 'Electron 与工具包', bg: 'var(--ch-pink)', category: '插件工具' },
];

type RouteState =
  | { view: 'catalog' }
  | { view: 'orders' }
  | { view: 'admin' }
  | { view: 'product'; productId: string };

function parseHash(): RouteState {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (raw === 'orders') return { view: 'orders' };
  if (raw === 'admin') return { view: 'admin' };
  if (raw.startsWith('product/')) {
    const id = decodeURIComponent(raw.slice('product/'.length));
    if (id) return { view: 'product', productId: id };
  }
  return { view: 'catalog' };
}

export function App() {
  const [route, setRoute] = useState<RouteState>(parseHash);
  const [category, setCategory] = useState<Category>('全部');
  const [delivery, setDelivery] = useState<DeliveryType>('全部');
  const [search, setSearch] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const [showTop, setShowTop] = useState(false);

  const [zhifuConfigured, setZhifuConfigured] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  const notify = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 2600);
  }, []);

  const navigate = useCallback((hash: string) => {
    window.location.hash = hash;
    setRoute(parseHash());
  }, []);

  const openProduct = useCallback(
    (p: Product) => {
      navigate(`product/${encodeURIComponent(p.id)}`);
    },
    [navigate],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [cfgRes, prodRes] = await Promise.all([api.getConfig(), api.listProducts()]);
      setZhifuConfigured(cfgRes.zhifuConfigured);
      setProducts(prodRes.items);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '加载失败，请检查后端服务');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    const onScroll = () => setShowTop(window.scrollY > 360);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(draftSearch.trim());
    if (route.view !== 'catalog') navigate('catalog');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== '全部' && p.category !== category) return false;
      if (delivery !== '全部' && p.delivery_type !== delivery) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.tech_stack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [products, category, delivery, search]);

  const activeProduct = useMemo(() => {
    if (route.view !== 'product') return null;
    return products.find((p) => p.id === route.productId || p.slug === route.productId) || null;
  }, [route, products]);

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    const sameCat = products.filter((p) => p.id !== activeProduct.id && p.category === activeProduct.category);
    const others = products.filter((p) => p.id !== activeProduct.id && p.category !== activeProduct.category);
    return [...sameCat, ...others].slice(0, 4);
  }, [activeProduct, products]);

  const showHero = route.view === 'catalog' && category === '全部' && delivery === '全部' && !search.trim();

  return (
    <div className="min-h-screen bg-[var(--gf-canvas)] text-[var(--gf-ink)] flex flex-col">
      {/* Signature Goofish bright yellow header (#FFE60F) */}
      <header className="sticky top-0 z-30 bg-[var(--gf-yellow)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
          <button
            type="button"
            onClick={() => {
              navigate('catalog');
              setCategory('全部');
              setSearch('');
              setDraftSearch('');
            }}
            className="flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-[10px] bg-[var(--gf-ink)] text-[var(--gf-yellow)] flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </span>
            <span className="text-[18px] font-bold tracking-[-0.02em] text-[var(--gf-ink)] hidden sm:inline">
              酷码集市
            </span>
          </button>

          {/* Capsule search bar: 2px solid #1F1F1F */}
          <form onSubmit={handleSearchSubmit} className="gf-search-wrap flex-1 min-w-0 max-w-[560px]">
            <Search className="w-4 h-4 text-[var(--gf-ink-muted)] mr-1.5 sm:mr-2 shrink-0 pointer-events-none" />
            <input
              type="search"
              className="gf-search-input"
              placeholder="搜商城、短剧、AI…"
              value={draftSearch}
              onChange={(e) => {
                setDraftSearch(e.target.value);
                if (!e.target.value) setSearch('');
              }}
            />
            <button type="submit" className="gf-search-btn px-3 sm:px-[18px] shrink-0">
              搜索
            </button>
          </form>

          <button
            type="button"
            onClick={() => navigate('orders')}
            aria-label="查单"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--gf-ink)] hover:opacity-75 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <KeyRound className="w-4 h-4" />
            <span className="hidden sm:inline">查单</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 py-4 space-y-4">
        {loadError && (
          <div className="gf-sheet p-4 bg-[var(--gf-danger-bg)] text-[var(--gf-danger)] text-[13.5px] flex items-center justify-between gap-3">
            <span>{loadError}</span>
            <button type="button" className="btn-secondary h-8 text-[12px]" onClick={loadData}>重试</button>
          </div>
        )}

        {route.view === 'catalog' && (
          <div className="anim-view space-y-4">
            {/* First-fold guide white card: Left category list | Right 2x2 candy channel cards */}
            {showHero && products.length >= 4 && (
              <section className="hidden md:grid gf-sheet p-4 grid-cols-[200px_1fr] gap-4">
                <div className="rounded-[16px] bg-[var(--gf-panel)] p-3 flex flex-col justify-between">
                  <div className="space-y-1">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className="w-full text-left px-3 h-9 rounded-[10px] text-[14px] font-medium text-[var(--gf-ink)] hover:text-[var(--gf-orange-hover)] hover:bg-white/70 cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <span>{cat}</span>
                        <span className="text-[12px] text-[var(--gf-ink-subtle)] tabular">
                          {cat === '全部'
                            ? products.length
                            : products.filter((p) => p.category === cat).length}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[var(--gf-divider)] px-3 text-[12px] text-[var(--gf-ink-muted)]">
                    支付即发卡密与清单
                  </div>
                </div>

                {/* 2x2 candy channel cards */}
                <div className="grid grid-cols-2 gap-3.5">
                  {CHANNEL_CARDS.map((card) => {
                    const samples = products.filter((p) => p.category === card.category).slice(0, 2);
                    return (
                      <div
                        key={card.title}
                        onClick={() => setCategory(card.category)}
                        className="gf-channel-card p-4 flex items-center justify-between gap-3 cursor-pointer"
                        style={{ background: card.bg }}
                      >
                        <div className="min-w-0">
                          <div className="text-[17px] font-bold text-[var(--gf-ink)] leading-tight">
                            {card.title}
                          </div>
                          <div className="mt-1 text-[12.5px] text-[var(--gf-ink-2)]/80">
                            {card.sub}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 bg-white/75 p-2 rounded-[14px]">
                          {samples.map((s) => (
                            <div
                              key={s.id}
                              className="w-[78px] text-center cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                openProduct(s);
                              }}
                            >
                              <div className="w-[78px] h-[54px] rounded-[10px] overflow-hidden bg-white">
                                <ProductCoverImage product={s} aspectClass="h-full" roundedClass="rounded-none" hoverZoom={false} />
                              </div>
                              <div className="mt-1 text-[12px] font-bold text-[var(--gf-price-alt)] tabular">
                                {formatMoney(s.price)}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Main product feed white card */}
            <section className="gf-sheet p-3 sm:p-5 space-y-4">
              {/* Filter capsule strip */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      data-active={category === cat}
                      onClick={() => setCategory(cat)}
                      className="gf-filter-tab shrink-0"
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  <select
                    aria-label="交付形态筛选"
                    className="field-select h-9 min-h-9 py-0 w-28 text-[13px] rounded-full"
                    value={delivery}
                    onChange={(e) => setDelivery(e.target.value as DeliveryType)}
                  >
                    {DELIVERIES.map((d) => (
                      <option key={d} value={d}>
                        {d === '全部' ? '全部形态' : d}
                      </option>
                    ))}
                  </select>
                  <span className="text-[12.5px] text-[var(--gf-ink-subtle)] tabular whitespace-nowrap">
                    {filtered.length} 件
                  </span>
                </div>
              </div>

              {/* Responsive Feed Grid: 2 cols mobile -> 4 cols desktop -> 5 cols ultra-wide */}
              {loading ? (
                <div className="py-20 text-center text-[14px] text-[var(--gf-ink-subtle)]">加载市集商品中…</div>
              ) : filtered.length === 0 ? (
                <div className="py-20 text-center space-y-3">
                  <p className="text-[14px] text-[var(--gf-ink-muted)] m-0">没有找到匹配的程序</p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setCategory('全部');
                      setDelivery('全部');
                      setSearch('');
                      setDraftSearch('');
                    }}
                  >
                    重置筛选
                  </button>
                </div>
              ) : (
                <div
                  key={`${category}-${delivery}-${search}`}
                  className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-1 sm:gap-2"
                >
                  {filtered.map((product, idx) => (
                    <article
                      key={product.id}
                      onClick={() => openProduct(product)}
                      className="gf-feed-card anim-card"
                      style={{ animationDelay: `${Math.min(idx, 7) * 28}ms` }}
                    >
                      <div className="aspect-[4/3] w-full rounded-[16px] overflow-hidden bg-[var(--gf-panel)]">
                        <ProductCoverImage product={product} aspectClass="h-full" roundedClass="rounded-none" hoverZoom={false} />
                      </div>

                      <div className="px-1.5 pt-2.5 pb-1.5 flex-1 flex flex-col">
                        <h2 className="text-[14.5px] sm:text-[15.5px] font-medium leading-[1.45] text-[var(--gf-ink)] m-0 line-clamp-2 min-h-[42px] sm:min-h-[45px]">
                          {product.title}
                        </h2>

                        <div className="mt-2 flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-1 min-w-0">
                            <span className="gf-price-sign">¥</span>
                            <span className="gf-price-num">{product.price}</span>
                            {product.original_price > product.price && (
                              <span className="hidden sm:inline text-[12px] text-[var(--gf-ink-subtle)] line-through tabular ml-1">
                                ¥{product.original_price}
                              </span>
                            )}
                          </div>
                          <span className="text-[11.5px] text-[var(--gf-ink-subtle)] tabular shrink-0">
                            {product.sold_count}人要
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span
                            className="inline-block text-[11.5px] px-2 py-0.5 rounded-[9px] truncate"
                            style={{ background: 'var(--gf-trust-bg)', color: 'var(--gf-trust-fg)' }}
                          >
                            {product.delivery_type}
                          </span>
                          <span className="text-[11.5px] text-[var(--gf-ink-subtle)] truncate">
                            {product.category}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {route.view === 'product' && (
          activeProduct ? (
            <ProductDetailPage
              product={activeProduct}
              related={relatedProducts}
              zhifuConfigured={zhifuConfigured}
              onBack={() => navigate('catalog')}
              onGoOrders={() => navigate('orders')}
              onSelectProduct={openProduct}
              onOrderUpdated={loadData}
              onNotify={notify}
            />
          ) : loading ? (
            <div className="gf-sheet py-24 text-center text-[14px] text-[var(--gf-ink-subtle)]">加载详情中…</div>
          ) : (
            <div className="gf-sheet py-20 text-center space-y-3">
              <p className="text-[14px] text-[var(--gf-ink-muted)] m-0">未找到该商品</p>
              <button type="button" className="btn-secondary" onClick={() => navigate('catalog')}>
                返回市集
              </button>
            </div>
          )
        )}

        {route.view === 'orders' && (
          <div className="anim-view gf-sheet p-5 sm:p-8">
            <OrdersView
              zhifuConfigured={zhifuConfigured}
              onNotify={notify}
              onGoCatalog={() => navigate('catalog')}
            />
          </div>
        )}

        {route.view === 'admin' && (
          <div className="anim-view gf-sheet p-5 sm:p-8">
            <AdminView onCatalogChanged={loadData} onNotify={notify} />
          </div>
        )}
      </main>

      {/* Floating right-side utility dock (wide desktop only so it never overlaps content at 1280px) */}
      <aside className="hidden 2xl:flex gf-float-dock flex-col items-center py-3 gap-2">
        <button
          type="button"
          onClick={() => navigate('orders')}
          className="flex flex-col items-center gap-0.5 text-[11px] text-[var(--gf-ink)] hover:text-[var(--gf-orange-hover)] cursor-pointer py-1 transition-colors"
        >
          <KeyRound className="w-4 h-4" />
          <span>查单</span>
        </button>
        <div
          className="overflow-hidden flex flex-col items-center transition-[height,opacity] duration-200"
          style={{ height: showTop ? 56 : 0, opacity: showTop ? 1 : 0 }}
        >
          <div className="w-8 h-px bg-[var(--gf-divider)] my-1.5" />
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex flex-col items-center gap-0.5 text-[11px] text-[var(--gf-ink)] hover:text-[var(--gf-orange-hover)] cursor-pointer py-1 transition-colors"
          >
            <ArrowUp className="w-4 h-4" />
            <span>顶部</span>
          </button>
        </div>
      </aside>

      {/* Deep charcoal footer (#333333 per Goofish spec) */}
      <footer className="bg-[var(--gf-footer)] text-[#bdbdbd] py-6 mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span>酷码集市 · 小程序与源码卡密交付</span>
          <span>{zhifuConfigured ? '支付FM 已连接' : '本地演示模式（待填回调域名）'}</span>
        </div>
      </footer>

      {toast &&
        createPortal(
          <div
            role="status"
            className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-full text-[13px] font-medium text-white anim-toast flex items-center gap-2"
            style={{
              background: toast.tone === 'err' ? 'var(--gf-danger)' : '#1f1f1f',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <span>{toast.msg}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="关闭提示"
              className="text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default App;

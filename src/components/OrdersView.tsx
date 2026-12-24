import { Check, Copy, Download, ExternalLink, Search } from 'lucide-react';
import { useState } from 'react';
import { api, apiUrl } from '../lib/api';
import { channelLabel, formatCompactTime, formatMoney, type Order } from '../types';

export function OrdersView({
  zhifuConfigured,
  onNotify,
  onGoCatalog,
}: {
  zhifuConfigured: boolean;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
  onGoCatalog: () => void;
}) {
  const [query, setQuery] = useState(() => window.localStorage.getItem('coolmart:contact') || '');
  const [results, setResults] = useState<Order[]>([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  const runLookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    if (q.length < 3) {
      setError('请输入下单时填写的完整联系方式或订单号');
      return;
    }
    setError('');
    setSearching(true);
    try {
      const res = await api.lookupOrders(q);
      setResults(res.items);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '查询失败');
    } finally {
      setSearching(false);
    }
  };

  const handleCopyKey = async (order: Order) => {
    if (!order.license_key) return;
    try {
      await navigator.clipboard.writeText(order.license_key);
      setCopiedId(order.id);
      onNotify(`已复制卡密 ${order.license_key}`, 'ok');
      window.setTimeout(() => setCopiedId((p) => (p === order.id ? null : p)), 1500);
    } catch {
      onNotify('复制失败，请手动复制', 'err');
    }
  };

  const handleDemoPay = async (order: Order) => {
    setPayingId(order.id);
    try {
      await api.payOrderDemo(order.id);
      onNotify(`订单 ${order.id} 已发货`, 'ok');
      await runLookup();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '操作失败', 'err');
    } finally {
      setPayingId(null);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#09090b] m-0">查单与提货</h1>
        <p className="text-[14px] text-[#71717a] m-0">
          输入下单时的完整联系方式（邮箱 / 微信号 / 手机号）或订单号即可提取卡密。
        </p>
      </div>

      <form onSubmit={runLookup} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#a1a1aa] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            className="field-input pl-10 h-11 bg-[#fafafa]"
            placeholder="例如：name@company.com 或订单号"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary h-11 px-6 shrink-0" disabled={searching}>
          {searching ? '查询中…' : '查询订单'}
        </button>
      </form>

      {error && (
        <div className="text-[13px] text-[var(--danger)] bg-[var(--danger-bg)] px-4 py-2.5 rounded-xl" role="alert">
          {error}
        </div>
      )}

      {!searched ? (
        <div className="bg-[#fafafa] border border-[#f0f0f2] rounded-2xl py-12 px-6 text-center space-y-2">
          <p className="text-[13.5px] text-[#71717a] m-0">
            为保护买家隐私，查单仅返回与你输入的联系方式或订单号完全匹配的记录。
          </p>
        </div>
      ) : results.length === 0 ? (
        <div className="bg-white border border-[#e4e4e7] rounded-2xl py-14 text-center space-y-3">
          <p className="text-[14px] text-[#71717a] m-0">未查询到匹配订单，请核对联系方式或订单号</p>
          <button type="button" className="btn-secondary" onClick={onGoCatalog}>
            返回商店
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#e4e4e7] rounded-2xl divide-y divide-[#f0f0f2]">
          {results.map((order) => (
            <div
              key={order.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="text-[15px] font-semibold text-[#09090b]">{order.product_title}</span>
                  <span
                    className={`text-[12px] font-medium ${
                      order.status === 'paid'
                        ? 'text-[#15803d]'
                        : order.status === 'pending'
                          ? 'text-[#b45309]'
                          : 'text-[#a1a1aa]'
                    }`}
                  >
                    {order.status === 'paid' ? '● 已发货' : order.status === 'pending' ? '● 待支付' : '已退款'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#71717a] tabular">
                  <span className="mono">{order.id}</span>
                  <span>{channelLabel(order.payment_channel)}</span>
                  <span className="whitespace-nowrap">{formatCompactTime(order.created_at)}</span>
                </div>
                {order.status === 'paid' && order.license_key && (
                  <button
                    type="button"
                    onClick={() => handleCopyKey(order)}
                    title="点击复制卡密"
                    className="inline-flex items-center gap-1.5 text-[12.5px] mono px-2.5 py-1 rounded-lg bg-[#f4f4f5] hover:bg-[#e4e4e7] text-[#09090b] cursor-pointer transition-colors"
                  >
                    <span>{order.license_key}</span>
                    {copiedId === order.id ? (
                      <Check className="w-3.5 h-3.5 text-[#15803d] anim-icon-swap" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#71717a]" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="text-[16px] font-semibold text-[#09090b] tabular">
                  {formatMoney(order.amount)}
                </span>
                {order.status === 'paid' ? (
                  <a
                    href={apiUrl(`/api/orders/${encodeURIComponent(order.id)}/manifest`)}
                    className="btn-secondary h-8 px-3 text-[12.5px] no-underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>交付清单</span>
                  </a>
                ) : order.status === 'pending' && order.pay_url ? (
                  <a
                    href={order.pay_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary h-8 px-3 text-[12.5px] no-underline"
                  >
                    <span>去支付</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : order.status === 'pending' && !zhifuConfigured ? (
                  <button
                    type="button"
                    className="btn-primary h-8 px-3 text-[12.5px]"
                    disabled={payingId === order.id}
                    onClick={() => handleDemoPay(order)}
                  >
                    {payingId === order.id ? '处理中…' : '模拟支付'}
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

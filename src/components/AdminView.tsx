import { Download, Lock, LogOut, Plus, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../lib/api';
import {
  channelLabel,
  formatCompactTime,
  formatMoney,
  type ClonePreset,
  type Order,
  type Product,
  type Stats,
} from '../types';
import { ConfirmModal } from './ConfirmModal';

export function AdminView({
  onCatalogChanged,
  onNotify,
}: {
  onCatalogChanged: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [shake, setShake] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [presets, setPresets] = useState<ClonePreset[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [tab, setTab] = useState<'products' | 'orders' | 'presets'>('products');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    danger?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('商业系统');
  const [deliveryType, setDeliveryType] = useState('小程序+源码');
  const [price, setPrice] = useState('299');
  const [originalPrice, setOriginalPrice] = useState('499');
  const [version, setVersion] = useState('v1.0.0');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState('');

  const loadAdminData = useCallback(async () => {
    try {
      const [prodRes, ordRes, preRes, statRes] = await Promise.all([
        api.listProducts({ includeAll: true }),
        api.listOrders(),
        api.getPresets(),
        api.getStats(),
      ]);
      setProducts(prodRes.items);
      setOrders(ordRes.items);
      setPresets(preRes.items);
      setStats(statRes);
    } catch (err) {
      if (err instanceof Error && err.message.includes('登录')) {
        setAuthenticated(false);
      } else {
        onNotify(err instanceof Error ? err.message : '加载管理数据失败', 'err');
      }
    }
  }, [onNotify]);

  useEffect(() => {
    api
      .getAdminSession()
      .then((res) => {
        setConfigured(res.configured);
        setAuthenticated(res.authenticated);
        if (res.authenticated) loadAdminData();
      })
      .catch(() => {
        setAuthenticated(false);
      })
      .finally(() => setAuthChecked(true));
  }, [loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    if (!passcode.trim()) {
      setLoginErr('请输入管理口令');
      setShake(true);
      window.setTimeout(() => setShake(false), 320);
      return;
    }
    setLoggingIn(true);
    try {
      await api.adminLogin(passcode.trim());
      setPasscode('');
      setAuthenticated(true);
      await loadAdminData();
      onNotify('已登录管理后台', 'ok');
    } catch (err) {
      setLoginErr(err instanceof Error ? err.message : '口令不正确');
      setShake(true);
      window.setTimeout(() => setShake(false), 320);
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await api.adminLogout();
    setAuthenticated(false);
    setProducts([]);
    setOrders([]);
    setStats(null);
    onNotify('已退出管理后台', 'ok');
  };

  if (!authChecked) {
    return <div className="py-24 text-center text-[14px] text-[#a1a1aa]">校验会话中…</div>;
  }

  if (!authenticated) {
    return (
      <div className="max-w-sm mx-auto py-16">
        <div
          className={`bg-white border border-[#e4e4e7] rounded-2xl p-6 space-y-5 ${shake ? 'anim-error-shake' : ''}`}
        >
          <div className="space-y-1.5 text-center">
            <div className="w-10 h-10 rounded-xl bg-[#f4f4f5] text-[#09090b] flex items-center justify-center mx-auto">
              <Lock className="w-4 h-4" />
            </div>
            <h1 className="text-[18px] font-semibold text-[#09090b] m-0">管理员验证</h1>
            <p className="text-[13px] text-[#71717a] m-0">
              {configured
                ? '请输入 .env 中配置的 ADMIN_PASSCODE 口令进入后台。'
                : '服务端尚未配置 ADMIN_PASSCODE，已禁止访问管理后台。'}
            </p>
          </div>
          {configured && (
            <form onSubmit={handleLogin} className="space-y-3">
              <input
                type="password"
                className="field-input text-center"
                placeholder="输入管理口令"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                autoFocus
              />
              {loginErr && (
                <div className="text-[12.5px] text-[var(--danger)] bg-[var(--danger-bg)] px-3 py-2 rounded-lg text-center" role="alert">
                  {loginErr}
                </div>
              )}
              <button type="submit" className="btn-primary w-full h-10" disabled={loggingIn}>
                {loggingIn ? '验证中…' : '进入管理后台'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setCategory('商业系统');
    setDeliveryType('小程序+源码');
    setPrice('299');
    setOriginalPrice('499');
    setVersion('v1.0.0');
    setFormErr('');
    setEditorOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setTitle(p.title);
    setSubtitle(p.subtitle);
    setCategory(p.category);
    setDeliveryType(p.delivery_type);
    setPrice(String(p.price));
    setOriginalPrice(String(p.original_price));
    setVersion(p.version);
    setFormErr('');
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormErr('请填写商品名称');
      return;
    }
    const pNum = Number(price);
    const oNum = Number(originalPrice);
    if (!Number.isFinite(pNum) || pNum < 0) {
      setFormErr('价格必须为非负数字');
      return;
    }
    setSaving(true);
    setFormErr('');
    try {
      if (editing) {
        await api.updateProduct(editing.id, {
          title: title.trim(),
          subtitle: subtitle.trim(),
          category: category as Product['category'],
          delivery_type: deliveryType as Product['delivery_type'],
          price: pNum,
          original_price: Math.max(pNum, Number.isFinite(oNum) ? oNum : pNum),
          version: version.trim() || 'v1.0.0',
        });
        onNotify(`已更新「${title.trim()}」`, 'ok');
      } else {
        await api.createProduct({
          title: title.trim(),
          subtitle: subtitle.trim() || '可部署商用源码交付包，含完整前后端代码与文档。',
          category,
          delivery_type: deliveryType,
          price: pNum,
          original_price: Math.max(pNum, Number.isFinite(oNum) ? oNum : pNum),
          version: version.trim() || 'v1.0.0',
        });
        onNotify(`已上架「${title.trim()}」`, 'ok');
      }
      setEditorOpen(false);
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (p: Product) => {
    const next = p.status === 'on_sale' ? 'draft' : 'on_sale';
    try {
      await api.updateProduct(p.id, { status: next });
      onNotify(`${p.title} 已${next === 'on_sale' ? '上架' : '下架'}`, 'ok');
      await loadAdminData();
      onCatalogChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '状态切换失败', 'err');
    }
  };

  const handleClonePreset = async (preset: ClonePreset) => {
    try {
      const res = await api.clonePreset(preset.key);
      onNotify(res.existed ? `「${preset.title}」已在商品库中` : `已克隆上架「${preset.title}」`, 'ok');
      await loadAdminData();
      onCatalogChanged();
      setTab('products');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导入失败', 'err');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#f0f0f2]">
        <div className="space-y-1.5">
          <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[#09090b] m-0">商品与订单</h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-[#71717a] tabular">
            <span>在售 <strong className="text-[#09090b] font-semibold">{stats?.onSaleProducts ?? 0}</strong> / {stats?.totalProducts ?? 0}</span>
            <span>累计交付 <strong className="text-[#09090b] font-semibold">{stats?.totalSold ?? 0}</strong></span>
            <span>实收 <strong className="text-[#09090b] font-semibold">{formatMoney(stats?.paidRevenue ?? 0)}</strong></span>
            <span className="inline-flex items-center gap-1.5 text-[#09090b] font-medium">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ background: stats?.zhifuConfigured ? 'var(--ok)' : '#b45309' }}
              />
              {stats?.zhifuConfigured ? '支付FM 已接入' : '支付FM 未配置'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn-secondary" onClick={() => setTab('presets')}>
            <Download className="w-3.5 h-3.5" />
            <span>克隆预设</span>
          </button>
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            <span>新增商品</span>
          </button>
          <button type="button" className="btn-ghost" onClick={handleLogout} title="退出登录">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-6 border-b border-[#f0f0f2]">
        {[
          { key: 'products', label: `商品库 (${products.length})` },
          { key: 'orders', label: `订单 (${orders.length})` },
          { key: 'presets', label: `预设库 (${presets.length})` },
        ].map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`pb-3 text-[13.5px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'border-[#09090b] text-[#09090b]' : 'border-transparent text-[#71717a] hover:text-[#09090b]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-[#e4e4e7] rounded-2xl overflow-hidden">
        {tab === 'products' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[640px]">
              <thead>
                <tr className="border-b border-[#f0f0f2] text-[12px] text-[#71717a] font-medium">
                  <th className="py-3 px-4">商品</th>
                  <th className="py-3 px-3 whitespace-nowrap">分类</th>
                  <th className="py-3 px-3 whitespace-nowrap">版本</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">售价</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">已售</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">在售</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0f2] text-[13.5px]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#09090b]">{p.title}</div>
                      <div className="text-[11.5px] text-[#a1a1aa] mono mt-0.5">{p.id} · {p.delivery_type}</div>
                    </td>
                    <td className="py-3 px-3 text-[#52525b] whitespace-nowrap">{p.category}</td>
                    <td className="py-3 px-3 mono text-[12.5px] text-[#71717a] whitespace-nowrap">{p.version}</td>
                    <td className="py-3 px-3 text-right font-semibold text-[#09090b] tabular whitespace-nowrap">
                      {formatMoney(p.price)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#52525b] tabular whitespace-nowrap">{p.sold_count}</td>
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.status === 'on_sale'}
                        aria-label={`切换 ${p.title} 上下架状态`}
                        title={p.status === 'on_sale' ? '点击下架' : '点击上架'}
                        data-checked={p.status === 'on_sale'}
                        className="switch-btn"
                        onClick={() => toggleStatus(p)}
                      >
                        <span className="switch-thumb" />
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button type="button" className="btn-ghost" onClick={() => openEdit(p)}>编辑</button>
                      <button
                        type="button"
                        className="btn-ghost text-[var(--danger)] hover:bg-[var(--danger-bg)]"
                        aria-label={`删除 ${p.title}`}
                        onClick={() =>
                          setConfirmState({
                            title: '删除商品',
                            message: `确定删除「${p.title}」吗？若已有订单请改为下架。`,
                            danger: true,
                            onConfirm: async () => {
                              try {
                                await api.deleteProduct(p.id);
                                onNotify('已删除商品', 'ok');
                                await loadAdminData();
                                onCatalogChanged();
                              } catch (err) {
                                onNotify(err instanceof Error ? err.message : '删除失败', 'err');
                              }
                            },
                          })
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'orders' && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left min-w-[660px]">
              <thead>
                <tr className="border-b border-[#f0f0f2] text-[12px] text-[#71717a] font-medium">
                  <th className="py-3 px-4">订单 / 商品</th>
                  <th className="py-3 px-3 whitespace-nowrap">联系方式</th>
                  <th className="py-3 px-3 whitespace-nowrap">渠道</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">金额</th>
                  <th className="py-3 px-3 whitespace-nowrap">状态</th>
                  <th className="py-3 px-3 whitespace-nowrap">时间</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f0f2] text-[13.5px]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#09090b]">{o.product_title}</div>
                      <div className="text-[11.5px] text-[#a1a1aa] mono mt-0.5">{o.id}</div>
                    </td>
                    <td className="py-3 px-3 text-[13px] text-[#52525b]">{o.buyer_email}</td>
                    <td className="py-3 px-3 text-[12.5px] text-[#71717a] whitespace-nowrap">
                      {channelLabel(o.payment_channel)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular whitespace-nowrap">
                      {formatMoney(o.amount)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-[12.5px]">
                      {o.status === 'paid' ? (
                        <span className="text-[#15803d] font-medium">已发货</span>
                      ) : o.status === 'pending' ? (
                        <span className="text-[#b45309] font-medium">待支付</span>
                      ) : (
                        <span className="text-[#a1a1aa]">已退款</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-[12px] text-[#71717a] tabular whitespace-nowrap">
                      {formatCompactTime(o.created_at)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {o.status === 'paid' ? (
                        <>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() =>
                              setConfirmState({
                                title: '重置卡密',
                                message: `重置后，订单 ${o.id} 的旧卡密将立即失效。`,
                                onConfirm: async () => {
                                  await api.rotateKey(o.id);
                                  onNotify('已生成新卡密', 'ok');
                                  await loadAdminData();
                                },
                              })
                            }
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>重置</span>
                          </button>
                          <button
                            type="button"
                            className="btn-ghost text-[var(--danger)] hover:bg-[var(--danger-bg)]"
                            onClick={() =>
                              setConfirmState({
                                title: '退款收回',
                                message: `确定将订单 ${o.id} 退款并清空卡密吗？`,
                                danger: true,
                                onConfirm: async () => {
                                  await api.refundOrder(o.id);
                                  onNotify('订单已退款', 'ok');
                                  await loadAdminData();
                                },
                              })
                            }
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>退款</span>
                          </button>
                        </>
                      ) : (
                        <span className="text-[12px] text-[#a1a1aa]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'presets' && (
          <div className="divide-y divide-[#f0f0f2]">
            {presets.map((preset) => (
              <div key={preset.key} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-[15px] font-semibold text-[#09090b]">{preset.title}</span>
                    <span className="text-[11.5px] mono text-[#a1a1aa]">{preset.version}</span>
                    <span className="text-[12px] text-[#71717a]">{preset.delivery_type}</span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#52525b] m-0">{preset.subtitle}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-[16px] font-semibold text-[#09090b] tabular">{formatMoney(preset.price)}</span>
                  <button type="button" className="btn-primary h-8 px-4 text-[12.5px]" onClick={() => handleClonePreset(preset)}>
                    克隆上架
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editorOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 modal-backdrop" onClick={() => setEditorOpen(false)}>
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6 modal-panel"
              style={{ boxShadow: 'var(--shadow-modal)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#f0f0f2]">
                <h3 className="text-[17px] font-semibold text-[#09090b] m-0">
                  {editing ? '编辑商品' : '新增商品'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  aria-label="关闭弹窗"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#71717a] hover:bg-[#f4f4f5] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSave} className="pt-4 space-y-3">
                <label className="block">
                  <span className="block text-[12.5px] font-medium text-[#09090b] mb-1">商品名称</span>
                  <input className="field-input" value={title} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label className="block">
                  <span className="block text-[12.5px] font-medium text-[#09090b] mb-1">简介</span>
                  <textarea className="field-textarea resize-none" rows={2} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-[12.5px] font-medium text-[#09090b] mb-1">分类</span>
                    <select className="field-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                      <option value="商业系统">商业系统</option>
                      <option value="AI 模块">AI 模块</option>
                      <option value="沟通客服">沟通客服</option>
                      <option value="插件工具">插件工具</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-[12.5px] font-medium text-[#09090b] mb-1">形态</span>
                    <select className="field-select" value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)}>
                      <option value="小程序+源码">小程序+源码</option>
                      <option value="服务端插件">服务端插件</option>
                      <option value="桌面端源码">桌面端源码</option>
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="block text-[12.5px] font-medium text-[#09090b] mb-1">售价</span>
                    <input type="number" min="0" className="field-input tabular" value={price} onChange={(e) => setPrice(e.target.value)} />
                  </label>
                  <label className="block">
                    <span className="block text-[12.5px] font-medium text-[#09090b] mb-1">原价</span>
                    <input type="number" min="0" className="field-input tabular" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} />
                  </label>
                  <label className="block">
                    <span className="block text-[12.5px] font-medium text-[#09090b] mb-1">版本</span>
                    <input className="field-input mono" value={version} onChange={(e) => setVersion(e.target.value)} />
                  </label>
                </div>
                {formErr && (
                  <div className="text-[12.5px] text-[var(--danger)] bg-[var(--danger-bg)] px-3 py-2 rounded-lg">
                    {formErr}
                  </div>
                )}
                <div className="pt-2 flex justify-end gap-2">
                  <button type="button" className="btn-secondary" onClick={() => setEditorOpen(false)}>取消</button>
                  <button type="submit" className="btn-primary" disabled={saving}>{saving ? '保存中…' : '保存'}</button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        danger={confirmState?.danger}
        onConfirm={async () => {
          if (confirmState) await confirmState.onConfirm();
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

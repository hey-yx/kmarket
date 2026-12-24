import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { db, initDatabase, serializeProduct } from './db.ts';
import { CLONE_PRESETS } from './seed.ts';
import {
  buildOrderReturnUrl,
  getPublicOrigin,
  getZhifuClient,
  getZhifuRuntimeConfig,
  isZhifuConfigured,
  normalizeChannel,
} from './zhifu.ts';

initDatabase();

const app = new Hono();
app.use('/api/*', cors({ origin: (o) => o || '*', credentials: true }));

const ADMIN_COOKIE = 'coolmart_admin_session';

function getAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function makeSessionToken(passcode: string): string {
  const ts = String(Date.now());
  const sig = createHmac('sha256', passcode).update(`coolmart-admin:${ts}`).digest('hex');
  return `${ts}.${sig}`;
}

function verifySessionToken(token: string | undefined, passcode: string): boolean {
  if (!token || !passcode) return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const ts = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^\d+$/.test(ts) || !sig) return false;
  // Session TTL: 7 days
  if (Date.now() - Number(ts) > 7 * 24 * 60 * 60 * 1000) return false;
  const expected = createHmac('sha256', passcode).update(`coolmart-admin:${ts}`).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function isAdminAuthenticated(c: import('hono').Context): boolean {
  const passcode = getAdminPasscode();
  if (!passcode) return false;
  return verifySessionToken(getCookie(c, ADMIN_COOKIE), passcode);
}

function requireAdmin(c: import('hono').Context): Response | null {
  if (!getAdminPasscode()) {
    return c.json({ error: '服务端未配置 ADMIN_PASSCODE，已禁用管理接口' }, 503);
  }
  if (!isAdminAuthenticated(c)) {
    return c.json({ error: '需要管理员登录' }, 401);
  }
  return null;
}

// Admin session endpoints
app.get('/api/admin/session', (c) => {
  return c.json({
    configured: Boolean(getAdminPasscode()),
    authenticated: isAdminAuthenticated(c),
  });
});

app.post('/api/admin/login', async (c) => {
  const expected = getAdminPasscode();
  if (!expected) {
    return c.json({ error: '服务端未配置 ADMIN_PASSCODE' }, 503);
  }
  const body = await c.req.json().catch(() => null);
  const input = String(body?.passcode || '').trim();
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return c.json({ error: '管理口令不正确' }, 401);
  }
  const token = makeSessionToken(expected);
  setCookie(c, ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return c.json({ ok: true, authenticated: true });
});

app.post('/api/admin/logout', (c) => {
  deleteCookie(c, ADMIN_COOKIE, { path: '/' });
  return c.json({ ok: true });
});

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function todayDate(): string {
  return nowStamp().slice(0, 10);
}

function generateOrderId(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const suffix = randomBytes(2).toString('hex').toUpperCase();
  return `CM${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${suffix}`;
}

function generateLicenseKey(productId: string): string {
  const short = productId.replace(/[^A-Z0-9]/gi, '').slice(-4).toUpperCase();
  const chunk = () => randomBytes(2).toString('hex').toUpperCase();
  return `CM-${short}-${chunk()}-${chunk()}-${chunk()}`;
}

function markOrderPaid(orderId: string): Record<string, unknown> | null {
  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: orderId }) as Record<string, unknown> | null;
  if (!order) return null;
  if (String(order.status) === 'paid') return order;
  if (String(order.status) === 'refunded') return order;

  const key = generateLicenseKey(String(order.product_id));
  const paidAt = nowStamp();
  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE orders SET status = 'paid', license_key = $key, paid_at = $paid_at WHERE id = $id AND status = 'pending'`,
    ).run({ $id: orderId, $key: key, $paid_at: paidAt });
    db.prepare(`UPDATE products SET sold_count = sold_count + 1 WHERE id = $pid`).run({
      $pid: String(order.product_id),
    });
  });
  tx();
  return db.query('SELECT * FROM orders WHERE id = $id').get({ $id: orderId }) as Record<string, unknown> | null;
}

app.get('/api/health', (c) => {
  return c.json({ ok: true, service: 'coolmart-api', zhifuConfigured: isZhifuConfigured(), time: nowStamp() });
});

app.get('/api/config', (c) => {
  return c.json({
    zhifuConfigured: isZhifuConfigured(),
    channels: [
      { key: 'wxpay', label: '微信支付' },
      { key: 'alipay', label: '支付宝' },
      { key: 'unionpay', label: '银联云闪付' },
    ],
  });
});

app.get('/api/presets', (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  return c.json({ items: CLONE_PRESETS });
});

app.get('/api/stats', (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const prodStats = db.query(`
    SELECT
      COUNT(*) as totalProducts,
      SUM(CASE WHEN status = 'on_sale' THEN 1 ELSE 0 END) as onSaleProducts,
      COALESCE(SUM(sold_count), 0) as totalSold
    FROM products
  `).get() as { totalProducts: number; onSaleProducts: number; totalSold: number };

  const orderStats = db.query(`
    SELECT
      COUNT(*) as totalOrders,
      SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paidOrders,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingOrders,
      COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paidRevenue
    FROM orders
  `).get() as {
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    paidRevenue: number;
  };

  return c.json({ ...prodStats, ...orderStats, zhifuConfigured: isZhifuConfigured() });
});

app.get('/api/products', (c) => {
  const category = c.req.query('category')?.trim() || '';
  const delivery = c.req.query('delivery')?.trim() || '';
  const q = c.req.query('q')?.trim().toLowerCase() || '';
  const includeAll = c.req.query('includeAll') === '1';

  const clauses: string[] = [];
  const params: Record<string, string> = {};

  if (includeAll && !isAdminAuthenticated(c)) {
    clauses.push('status = $status');
    params.$status = 'on_sale';
  } else if (!includeAll) {
    clauses.push('status = $status');
    params.$status = 'on_sale';
  }
  if (category && category !== '全部') {
    clauses.push('category = $category');
    params.$category = category;
  }
  if (delivery && delivery !== '全部') {
    clauses.push('delivery_type = $delivery');
    params.$delivery = delivery;
  }
  if (q) {
    clauses.push('(LOWER(title) LIKE $q OR LOWER(subtitle) LIKE $q OR LOWER(tech_stack) LIKE $q OR LOWER(id) LIKE $q)');
    params.$q = `%${q}%`;
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .query(`SELECT * FROM products ${where} ORDER BY is_featured DESC, sold_count DESC, updated_at DESC`)
    .all(params) as Record<string, unknown>[];

  return c.json({ items: rows.map(serializeProduct) });
});

app.get('/api/products/:id', (c) => {
  const id = c.req.param('id');
  const row = db.query('SELECT * FROM products WHERE id = $id OR slug = $id').get({ $id: id }) as
    | Record<string, unknown>
    | null;
  if (!row) return c.json({ error: '未找到该商品' }, 404);
  return c.json({ item: serializeProduct(row) });
});

app.post('/api/products', async (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const body = await c.req.json().catch(() => null);
  if (!body || !body.title || typeof body.price !== 'number') {
    return c.json({ error: '缺少必填字段（标题与价格）' }, 400);
  }
  const code = randomBytes(2).toString('hex').toUpperCase();
  const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `CM-CUST-${code}`;
  const slug =
    typeof body.slug === 'string' && body.slug.trim()
      ? body.slug.trim()
      : `${id.toLowerCase()}-${Date.now().toString(36)}`;
  const price = Math.max(0, Math.round(body.price));
  const originalPrice = Math.max(price, Math.round(Number(body.original_price ?? price)));

  try {
    db.prepare(`
      INSERT INTO products (
        id, slug, title, subtitle, category, delivery_type,
        price, original_price, sold_count, version, updated_at, status,
        tech_stack, platforms, bonus_modules, features,
        repo_tree, deploy_cmd, repo_url, demo_url, source_ref, is_featured
      ) VALUES (
        $id, $slug, $title, $subtitle, $category, $delivery_type,
        $price, $original_price, $sold_count, $version, $updated_at, $status,
        $tech_stack, $platforms, $bonus_modules, $features,
        $repo_tree, $deploy_cmd, $repo_url, $demo_url, $source_ref, $is_featured
      )
    `).run({
      $id: id,
      $slug: slug,
      $title: String(body.title).trim(),
      $subtitle: String(body.subtitle || '可部署商用源码交付包，含完整前后端代码与文档。').trim(),
      $category: String(body.category || '插件工具'),
      $delivery_type: String(body.delivery_type || '服务端插件'),
      $price: price,
      $original_price: originalPrice,
      $sold_count: 0,
      $version: String(body.version || 'v1.0.0'),
      $updated_at: todayDate(),
      $status: body.status === 'draft' ? 'draft' : 'on_sale',
      $tech_stack: JSON.stringify(Array.isArray(body.tech_stack) ? body.tech_stack : ['cool-admin-node', 'Vue 3']),
      $platforms: JSON.stringify(Array.isArray(body.platforms) ? body.platforms : ['PC 管理后台']),
      $bonus_modules: JSON.stringify(Array.isArray(body.bonus_modules) ? body.bonus_modules : []),
      $features: JSON.stringify(Array.isArray(body.features) ? body.features : ['完整源码交付', '基础部署说明文档']),
      $repo_tree: String(body.repo_tree || `${slug}/\n├── server/\n├── client/\n└── README.md`),
      $deploy_cmd: String(body.deploy_cmd || `git clone https://git.coolmart.local/releases/${slug}.git\ncd ${slug} && pnpm install`),
      $repo_url: String(body.repo_url || `https://git.coolmart.local/releases/${slug}.git`),
      $demo_url: String(body.demo_url || 'https://cool-admin.com/plugin'),
      $source_ref: String(body.source_ref || '自定义录入商品'),
      $is_featured: body.is_featured ? 1 : 0,
    });
  } catch (err) {
    return c.json({ error: `创建失败：${err instanceof Error ? err.message : '数据冲突'}` }, 409);
  }

  const created = db.query('SELECT * FROM products WHERE id = $id').get({ $id: id }) as Record<string, unknown>;
  return c.json({ item: serializeProduct(created) }, 201);
});

app.post('/api/products/clone-preset', async (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const body = await c.req.json().catch(() => null);
  const preset = CLONE_PRESETS.find((p) => p.key === body?.key);
  if (!preset) return c.json({ error: '未找到指定预设程序' }, 404);

  const existing = db.query('SELECT * FROM products WHERE slug = $slug').get({ $slug: preset.key }) as
    | Record<string, unknown>
    | null;
  if (existing) {
    return c.json({ item: serializeProduct(existing), existed: true });
  }

  const id = `CM-IMP-${randomBytes(2).toString('hex').toUpperCase()}`;
  db.prepare(`
    INSERT INTO products (
      id, slug, title, subtitle, category, delivery_type,
      price, original_price, sold_count, version, updated_at, status,
      tech_stack, platforms, bonus_modules, features,
      repo_tree, deploy_cmd, repo_url, demo_url, source_ref, is_featured
    ) VALUES (
      $id, $slug, $title, $subtitle, $category, $delivery_type,
      $price, $original_price, 0, $version, $updated_at, 'on_sale',
      $tech_stack, $platforms, $bonus_modules, $features,
      $repo_tree, $deploy_cmd, $repo_url, $demo_url, $source_ref, 0
    )
  `).run({
    $id: id,
    $slug: preset.key,
    $title: preset.title,
    $subtitle: preset.subtitle,
    $category: preset.category,
    $delivery_type: preset.delivery_type,
    $price: preset.price,
    $original_price: preset.original_price,
    $version: preset.version,
    $updated_at: todayDate(),
    $tech_stack: JSON.stringify(preset.tech_stack),
    $platforms: JSON.stringify(preset.platforms),
    $bonus_modules: JSON.stringify(['含部署文档']),
    $features: JSON.stringify([
      '从 cool-admin 参考预设一键克隆导入',
      '下单留下联系方式，支付后即发授权码与清单',
    ]),
    $repo_tree: `${preset.key}/\n├── src/\n├── docs/install.md\n└── package.json`,
    $deploy_cmd: `git clone https://git.coolmart.local/releases/${preset.key}.git\ncd ${preset.key} && pnpm install`,
    $repo_url: `https://git.coolmart.local/releases/${preset.key}.git`,
    $demo_url: 'https://cool-admin.com/plugin',
    $source_ref: preset.source_ref,
  });

  const created = db.query('SELECT * FROM products WHERE id = $id').get({ $id: id }) as Record<string, unknown>;
  return c.json({ item: serializeProduct(created), existed: false }, 201);
});

app.patch('/api/products/:id', async (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const id = c.req.param('id');
  const existing = db.query('SELECT * FROM products WHERE id = $id').get({ $id: id }) as Record<string, unknown> | null;
  if (!existing) return c.json({ error: '商品不存在' }, 404);

  const body = await c.req.json().catch(() => ({}));
  const nextTitle = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : String(existing.title);
  const nextSubtitle = typeof body.subtitle === 'string' ? body.subtitle.trim() : String(existing.subtitle);
  const nextPrice = typeof body.price === 'number' ? Math.max(0, Math.round(body.price)) : Number(existing.price);
  const nextOrig =
    typeof body.original_price === 'number'
      ? Math.max(nextPrice, Math.round(body.original_price))
      : Number(existing.original_price);
  const nextStatus =
    body.status === 'on_sale' || body.status === 'draft' || body.status === 'archived'
      ? body.status
      : String(existing.status);
  const nextVersion = typeof body.version === 'string' && body.version.trim() ? body.version.trim() : String(existing.version);
  const nextCategory = typeof body.category === 'string' && body.category.trim() ? body.category.trim() : String(existing.category);
  const nextDelivery =
    typeof body.delivery_type === 'string' && body.delivery_type.trim()
      ? body.delivery_type.trim()
      : String(existing.delivery_type);

  db.prepare(`
    UPDATE products
    SET title = $title,
        subtitle = $subtitle,
        price = $price,
        original_price = $original_price,
        status = $status,
        version = $version,
        category = $category,
        delivery_type = $delivery_type,
        updated_at = $updated_at
    WHERE id = $id
  `).run({
    $id: id,
    $title: nextTitle,
    $subtitle: nextSubtitle,
    $price: nextPrice,
    $original_price: nextOrig,
    $status: nextStatus,
    $version: nextVersion,
    $category: nextCategory,
    $delivery_type: nextDelivery,
    $updated_at: todayDate(),
  });

  const updated = db.query('SELECT * FROM products WHERE id = $id').get({ $id: id }) as Record<string, unknown>;
  return c.json({ item: serializeProduct(updated) });
});

app.delete('/api/products/:id', (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const id = c.req.param('id');
  const existing = db.query('SELECT id FROM products WHERE id = $id').get({ $id: id });
  if (!existing) return c.json({ error: '商品不存在' }, 404);

  const used = db.query('SELECT COUNT(*) as c FROM orders WHERE product_id = $id').get({ $id: id }) as { c: number };
  if (used.c > 0) {
    return c.json({ error: `该商品已有 ${used.c} 条订单记录，请改为下架` }, 409);
  }
  db.prepare('DELETE FROM products WHERE id = $id').run({ $id: id });
  return c.json({ ok: true });
});

// Public buyer order lookup: requires exact order ID or exact contact (never dumps all orders)
app.get('/api/orders/lookup', (c) => {
  const q = c.req.query('q')?.trim() || '';
  if (q.length < 3) {
    return c.json({ error: '请输入完整的订单号或下单联系方式' }, 400);
  }
  const rows = db
    .query(
      `SELECT id, product_id, product_title, amount, buyer_email, payment_channel, status, license_key, pay_url, created_at, paid_at
       FROM orders
       WHERE LOWER(id) = LOWER($q) OR LOWER(buyer_email) = LOWER($q)
       ORDER BY created_at DESC`,
    )
    .all({ $q: q });
  return c.json({ items: rows });
});

app.get('/api/orders', (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const status = c.req.query('status')?.trim() || '';
  const q = c.req.query('q')?.trim().toLowerCase() || '';
  const clauses: string[] = [];
  const params: Record<string, string> = {};

  if (status && status !== 'all') {
    clauses.push('status = $status');
    params.$status = status;
  }
  if (q) {
    clauses.push('(LOWER(id) LIKE $q OR LOWER(product_title) LIKE $q OR LOWER(buyer_email) LIKE $q OR LOWER(buyer_name) LIKE $q OR LOWER(license_key) LIKE $q)');
    params.$q = `%${q}%`;
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.query(`SELECT * FROM orders ${where} ORDER BY created_at DESC, id DESC`).all(params);
  return c.json({ items: rows });
});

app.post('/api/orders', async (c) => {
  const body = await c.req.json().catch(() => null);
  const contact = String(body?.contact || body?.buyer_email || '').trim();
  if (!body?.product_id || !contact) {
    return c.json({ error: '请填写联系方式（邮箱、微信号或手机号）' }, 400);
  }
  if (contact.length < 3 || contact.length > 100) {
    return c.json({ error: '联系方式长度不合法' }, 400);
  }

  const product = db.query('SELECT * FROM products WHERE id = $id').get({ $id: String(body.product_id) }) as
    | Record<string, unknown>
    | null;
  if (!product) return c.json({ error: '商品不存在或已下架' }, 404);
  if (String(product.status) !== 'on_sale') return c.json({ error: '该商品当前不可购买' }, 400);

  const amount = Math.max(0, Math.round(Number(product.price)));
  const channel = normalizeChannel(body.payment_channel);
  const orderId = generateOrderId();
  let payUrl = '';
  let platformOrderId = '';

  if (isZhifuConfigured()) {
    try {
      const cfg = getZhifuRuntimeConfig();
      const origin = getPublicOrigin(new URL(c.req.url).origin);
      const result = await getZhifuClient().createOrder({
        channel,
        outTradeNo: orderId,
        cents: amount * 100,
        subject: String(product.title).slice(0, 60),
        body: `酷码集市 - ${String(product.title)} (${String(product.id)})`,
        returnUrl: buildOrderReturnUrl(origin, orderId, cfg.returnUrl),
      });
      payUrl = result.payUrl;
      platformOrderId = result.platformOrderId;
    } catch (err) {
      return c.json(
        { error: `支付下单失败：${err instanceof Error ? err.message : '通道异常'}` },
        502,
      );
    }
  }

  db.prepare(`
    INSERT INTO orders (
      id, product_id, product_title, edition, edition_label,
      amount, buyer_name, buyer_email, payment_channel, status,
      license_key, pay_url, platform_order_id, created_at, paid_at
    ) VALUES (
      $id, $product_id, $product_title, 'standard', '源码交付',
      $amount, '', $contact, $payment_channel, 'pending',
      '', $pay_url, $platform_order_id, $created_at, ''
    )
  `).run({
    $id: orderId,
    $product_id: String(product.id),
    $product_title: String(product.title),
    $amount: amount,
    $contact: contact,
    $payment_channel: channel,
    $pay_url: payUrl,
    $platform_order_id: platformOrderId,
    $created_at: nowStamp(),
  });

  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: orderId });
  return c.json({ item: order, mode: payUrl ? 'zhifufm' : 'local_demo' }, 201);
});

// Active order status check (polls zhifufm queryOrder when configured)
app.get('/api/orders/:id/status', async (c) => {
  const id = c.req.param('id');
  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: id }) as Record<string, unknown> | null;
  if (!order) return c.json({ error: '订单不存在' }, 404);

  if (String(order.status) === 'pending' && isZhifuConfigured()) {
    try {
      const status = await getZhifuClient().queryOrder(id, String(order.platform_order_id || ''));
      if (status?.paid) {
        const expectedCents = Number(order.amount) * 100;
        const reportedCents = status.totalFee ? Math.round(Number(status.totalFee) * 100) : expectedCents;
        if (!Number.isFinite(reportedCents) || reportedCents === expectedCents) {
          const updated = markOrderPaid(id);
          return c.json({ item: updated });
        }
      }
    } catch {
      // keep pending on transient query errors
    }
  }
  return c.json({ item: order });
});

// zhifufm async notify webhook (supports GET query + POST form/json)
async function handleZhifuNotify(c: import('hono').Context) {
  if (!isZhifuConfigured()) {
    return c.text('fail', 503);
  }
  const query = c.req.query();
  let bodyParams: Record<string, unknown> = {};
  const ct = c.req.header('content-type') || '';
  if (c.req.method === 'POST') {
    if (ct.includes('application/json')) {
      bodyParams = (await c.req.json().catch(() => ({}))) || {};
    } else {
      const fd = await c.req.parseBody().catch(() => ({}));
      bodyParams = fd as Record<string, unknown>;
    }
  }
  const merged = { ...query, ...bodyParams };
  const parsed = await getZhifuClient().parseNotify(merged);
  if (!parsed.verified) {
    return c.text('fail', 400);
  }
  if (!parsed.paid || !parsed.outTradeNo) {
    return c.text('success');
  }
  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: parsed.outTradeNo }) as
    | Record<string, unknown>
    | null;
  if (!order) {
    return c.text('fail', 404);
  }
  const expectedCents = Number(order.amount) * 100;
  if (parsed.amountCents > 0 && parsed.amountCents !== expectedCents) {
    return c.text('fail', 400);
  }
  markOrderPaid(parsed.outTradeNo);
  return c.text('success');
}

app.get('/api/pay/notify', handleZhifuNotify);
app.post('/api/pay/notify', handleZhifuNotify);

// Local demo simulated payment (only allowed when zhifufm is not configured)
app.post('/api/orders/:id/pay', (c) => {
  const id = c.req.param('id');
  if (isZhifuConfigured()) {
    return c.json({ error: '已接入真实支付通道，请完成在线支付等待回调' }, 403);
  }
  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: id }) as Record<string, unknown> | null;
  if (!order) return c.json({ error: '订单不存在' }, 404);
  if (String(order.status) === 'refunded') return c.json({ error: '已退款订单不可重新支付' }, 400);
  const updated = markOrderPaid(id);
  return c.json({ item: updated });
});

app.post('/api/orders/:id/refund', (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const id = c.req.param('id');
  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: id }) as Record<string, unknown> | null;
  if (!order) return c.json({ error: '订单不存在' }, 404);
  db.prepare(`UPDATE orders SET status = 'refunded', license_key = '' WHERE id = $id`).run({ $id: id });
  const updated = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: id });
  return c.json({ item: updated });
});

app.post('/api/orders/:id/rotate-key', (c) => {
  const denied = requireAdmin(c);
  if (denied) return denied;
  const id = c.req.param('id');
  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: id }) as Record<string, unknown> | null;
  if (!order) return c.json({ error: '订单不存在' }, 404);
  if (String(order.status) !== 'paid') return c.json({ error: '仅已支付订单可重置卡密' }, 400);
  const newKey = generateLicenseKey(String(order.product_id));
  db.prepare(`UPDATE orders SET license_key = $key WHERE id = $id`).run({ $id: id, $key: newKey });
  const updated = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: id });
  return c.json({ item: updated });
});

app.get('/api/orders/:id/manifest', (c) => {
  const id = c.req.param('id');
  const order = db.query('SELECT * FROM orders WHERE id = $id').get({ $id: id }) as Record<string, unknown> | null;
  if (!order) return c.json({ error: '订单不存在' }, 404);
  if (String(order.status) !== 'paid') return c.json({ error: '订单未支付，无法下载交付清单' }, 403);

  const product = db.query('SELECT * FROM products WHERE id = $id').get({ $id: String(order.product_id) }) as
    | Record<string, unknown>
    | null;
  const serialized = product ? serializeProduct(product) : null;

  const content = [
    `# 酷码集市 · 源码交付清单`,
    ``,
    `订单编号：${order.id}`,
    `商品名称：${order.product_title} (${order.product_id})`,
    `联系方式：${order.buyer_email}`,
    `交付卡密：${order.license_key}`,
    `签发时间：${order.paid_at}`,
    ``,
    `## 快速拉取与启动`,
    serialized?.deploy_cmd || `git clone https://git.coolmart.local/releases/${order.product_id}.git`,
    ``,
    `## 工程目录结构`,
    serialized?.repo_tree || '(请联系客服获取私有仓库权限)',
  ].join('\n');

  return new Response(content, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="${order.id}-delivery.md"`,
    },
  });
});

// Serve static build in production
const DIST_DIR = resolve(process.cwd(), 'dist');
app.get('*', async (c) => {
  const reqPath = c.req.path;
  if (reqPath.startsWith('/api/')) {
    return c.json({ error: '接口不存在' }, 404);
  }
  const safePath = resolve(DIST_DIR, reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, ''));
  if (safePath.startsWith(DIST_DIR) && existsSync(safePath)) {
    const file = Bun.file(safePath);
    if (file.size > 0) return new Response(file);
  }
  const indexHtml = resolve(DIST_DIR, 'index.html');
  if (existsSync(indexHtml)) {
    return new Response(Bun.file(indexHtml), {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  return c.text('前端未构建，请先运行 bun run build 或使用 bun run dev', 404);
});

const PORT = Number(process.env.PORT || 3710);
console.log(`[coolmart] API listening on http://127.0.0.1:${PORT} (zhifufm: ${isZhifuConfigured() ? 'enabled' : 'local_demo'})`);

export default {
  port: PORT,
  fetch: app.fetch,
};

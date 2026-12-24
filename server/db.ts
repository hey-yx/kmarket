import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { INITIAL_PRODUCTS } from './seed.ts';

const DATA_DIR = resolve(process.cwd(), 'data');
mkdirSync(DATA_DIR, { recursive: true });

export const DB_PATH = resolve(DATA_DIR, 'coolmart.db');
export const db = new Database(DB_PATH, { create: true });

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      category TEXT NOT NULL,
      delivery_type TEXT NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER NOT NULL,
      sold_count INTEGER NOT NULL DEFAULT 0,
      version TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'on_sale',
      tech_stack TEXT NOT NULL DEFAULT '[]',
      platforms TEXT NOT NULL DEFAULT '[]',
      bonus_modules TEXT NOT NULL DEFAULT '[]',
      features TEXT NOT NULL DEFAULT '[]',
      repo_tree TEXT NOT NULL DEFAULT '',
      deploy_cmd TEXT NOT NULL DEFAULT '',
      repo_url TEXT NOT NULL DEFAULT '',
      demo_url TEXT NOT NULL DEFAULT '',
      source_ref TEXT NOT NULL DEFAULT '',
      cover_url TEXT NOT NULL DEFAULT '',
      gallery TEXT NOT NULL DEFAULT '[]',
      is_featured INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_title TEXT NOT NULL,
      edition TEXT NOT NULL DEFAULT 'standard',
      edition_label TEXT NOT NULL DEFAULT '源码授权',
      amount INTEGER NOT NULL,
      buyer_name TEXT NOT NULL DEFAULT '',
      buyer_email TEXT NOT NULL,
      payment_channel TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      license_key TEXT NOT NULL DEFAULT '',
      pay_url TEXT NOT NULL DEFAULT '',
      platform_order_id TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      paid_at TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
    );
  `);

  // Safe migration for existing coolmart.db files
  const pCols = db.query('PRAGMA table_info(products)').all() as { name: string }[];
  const pNames = new Set(pCols.map((c) => c.name));
  if (!pNames.has('cover_url')) {
    db.exec(`ALTER TABLE products ADD COLUMN cover_url TEXT NOT NULL DEFAULT '';`);
  }
  if (!pNames.has('gallery')) {
    db.exec(`ALTER TABLE products ADD COLUMN gallery TEXT NOT NULL DEFAULT '[]';`);
  }

  const cols = db.query('PRAGMA table_info(orders)').all() as { name: string }[];
  const names = new Set(cols.map((c) => c.name));
  if (!names.has('pay_url')) {
    db.exec(`ALTER TABLE orders ADD COLUMN pay_url TEXT NOT NULL DEFAULT '';`);
  }
  if (!names.has('platform_order_id')) {
    db.exec(`ALTER TABLE orders ADD COLUMN platform_order_id TEXT NOT NULL DEFAULT '';`);
  }

  const countRow = db.query('SELECT COUNT(*) as c FROM products').get() as { c: number };
  if (countRow.c === 0) {
    const insert = db.prepare(`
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
    `);
    const tx = db.transaction(() => {
      for (const p of INITIAL_PRODUCTS) {
        insert.run({
          $id: p.id,
          $slug: p.slug,
          $title: p.title,
          $subtitle: p.subtitle,
          $category: p.category,
          $delivery_type: p.delivery_type,
          $price: p.price,
          $original_price: p.original_price,
          $sold_count: p.sold_count,
          $version: p.version,
          $updated_at: p.updated_at,
          $status: p.status,
          $tech_stack: JSON.stringify(p.tech_stack),
          $platforms: JSON.stringify(p.platforms),
          $bonus_modules: JSON.stringify(p.bonus_modules),
          $features: JSON.stringify(p.features),
          $repo_tree: p.repo_tree,
          $deploy_cmd: p.deploy_cmd,
          $repo_url: p.repo_url,
          $demo_url: p.demo_url,
          $source_ref: p.source_ref,
          $is_featured: p.is_featured,
        });
      }
    });
    tx();
  }

  const orderCount = db.query('SELECT COUNT(*) as c FROM orders').get() as { c: number };
  if (orderCount.c === 0) {
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        id, product_id, product_title, edition, edition_label,
        amount, buyer_name, buyer_email, payment_channel, status,
        license_key, created_at, paid_at
      ) VALUES (
        $id, $product_id, $product_title, $edition, $edition_label,
        $amount, $buyer_name, $buyer_email, $payment_channel, $status,
        $license_key, $created_at, $paid_at
      )
    `);
    insertOrder.run({
      $id: 'ORD-20261221-A8F2',
      $product_id: 'CM-MALL-01',
      $product_title: '完整商城项目（小程序 / H5 / APP）',
      $edition: 'pro',
      $edition_label: '源码增强版',
      $amount: 1199,
      $buyer_name: '林致远',
      $buyer_email: 'zhiyuan@demo-studio.cn',
      $payment_channel: 'wechat',
      $status: 'paid',
      $license_key: 'CM-PRO-MALL-7K9P-4R2X-8V1N',
      $created_at: '2026-12-21 14:22',
      $paid_at: '2026-12-21 14:23',
    });
    insertOrder.run({
      $id: 'ORD-20261223-C31E',
      $product_id: 'CM-AI-06',
      $product_title: 'AI 流程编排 + 知识库 + 知识图谱',
      $edition: 'standard',
      $edition_label: '源码标准版',
      $amount: 399,
      $buyer_name: '周明',
      $buyer_email: 'ming.zhou@acme-dev.cn',
      $payment_channel: 'alipay',
      $status: 'paid',
      $license_key: 'CM-STD-AI06-3M8Q-9T5K-2D7J',
      $created_at: '2026-12-23 10:08',
      $paid_at: '2026-12-23 10:09',
    });
    insertOrder.run({
      $id: 'ORD-20261224-F94D',
      $product_id: 'CM-EDU-03',
      $product_title: '知识付费系统（带 AI 客服）',
      $edition: 'standard',
      $edition_label: '源码标准版',
      $amount: 499,
      $buyer_name: '陈佳宁',
      $buyer_email: 'jianing@edu-lab.cn',
      $payment_channel: 'wechat',
      $status: 'pending',
      $license_key: '',
      $created_at: '2026-12-24 18:45',
      $paid_at: '',
    });
  }
}

export function serializeProduct(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle),
    category: String(row.category),
    delivery_type: String(row.delivery_type),
    price: Number(row.price),
    original_price: Number(row.original_price),
    sold_count: Number(row.sold_count),
    version: String(row.version),
    updated_at: String(row.updated_at),
    status: String(row.status),
    tech_stack: safeParseArray(row.tech_stack),
    platforms: safeParseArray(row.platforms),
    bonus_modules: safeParseArray(row.bonus_modules),
    features: safeParseArray(row.features),
    repo_tree: String(row.repo_tree || ''),
    deploy_cmd: String(row.deploy_cmd || ''),
    repo_url: String(row.repo_url || ''),
    demo_url: String(row.demo_url || ''),
    source_ref: String(row.source_ref || ''),
    cover_url: String(row.cover_url || ''),
    gallery: safeParseArray(row.gallery),
    is_featured: Boolean(row.is_featured),
  };
}

function safeParseArray(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val !== 'string') return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

import { createZhifuClient, type Channel, type ZhifuClient } from '../vendor/zhifufm-sdk/src/index.ts';

export interface ZhifuRuntimeConfig {
  baseUrl: string;
  mchNum: string;
  privateKey: string;
  platformPublicKey: string;
  notifyUrl: string;
  returnUrl: string;
  payDurationMin: number;
}

export function getZhifuRuntimeConfig(): ZhifuRuntimeConfig {
  const rawDuration = Number(process.env.ZHIFU_PAY_DURATION || 10);
  const payDurationMin = Number.isFinite(rawDuration)
    ? Math.min(15, Math.max(1, Math.round(rawDuration)))
    : 10;

  return {
    baseUrl:
      process.env.ZHIFU_BASE_URL ||
      'https://api-xxxx.zhifu.fm.it88168.com/api',
    mchNum: (process.env.ZHIFU_MCH_NUM || '').trim(),
    privateKey: (process.env.ZHIFU_PRIVATE_KEY || '').trim(),
    platformPublicKey: (process.env.ZHIFU_PLATFORM_PUBLIC_KEY || '').trim(),
    notifyUrl: (process.env.ZHIFU_NOTIFY_URL || '').trim(),
    returnUrl: (process.env.ZHIFU_RETURN_URL || '').trim(),
    payDurationMin,
  };
}

let cachedClient: ZhifuClient | null = null;
let cachedSignature = '';

export function getZhifuClient(): ZhifuClient {
  const cfg = getZhifuRuntimeConfig();
  const sig = [
    cfg.baseUrl,
    cfg.mchNum,
    cfg.privateKey,
    cfg.platformPublicKey,
    cfg.notifyUrl,
    cfg.returnUrl,
    cfg.payDurationMin,
  ].join('|');
  if (!cachedClient || cachedSignature !== sig) {
    cachedClient = createZhifuClient({
      baseUrl: cfg.baseUrl,
      mchNum: cfg.mchNum,
      privateKey: cfg.privateKey,
      platformPublicKey: cfg.platformPublicKey || undefined,
      notifyUrl: cfg.notifyUrl,
      returnUrl: cfg.returnUrl || undefined,
      payDurationMin: cfg.payDurationMin,
      timeoutMs: 15000,
    });
    cachedSignature = sig;
  }
  return cachedClient;
}

export function isZhifuConfigured(): boolean {
  const cfg = getZhifuRuntimeConfig();
  return Boolean(
    cfg.baseUrl &&
      cfg.mchNum &&
      cfg.privateKey &&
      cfg.notifyUrl &&
      !cfg.mchNum.startsWith('encrypted:') &&
      !cfg.notifyUrl.includes('your-domain.com') &&
      getZhifuClient().configured(),
  );
}

export function normalizeChannel(value: unknown): Channel {
  if (value === 'alipay' || value === 'unionpay') return value;
  return 'wxpay';
}

export function getPublicOrigin(fallbackOrigin: string): string {
  const configured = (process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  const notifyUrl = (process.env.ZHIFU_NOTIFY_URL || '').trim();
  if (notifyUrl && !notifyUrl.includes('your-domain.com')) {
    try {
      return new URL(notifyUrl).origin;
    } catch {
      // ignore
    }
  }
  return fallbackOrigin;
}

export function buildOrderReturnUrl(
  publicOrigin: string,
  orderId: string,
  configuredReturnUrl?: string,
): string {
  const fallback = `${publicOrigin.replace(/\/+$/, '')}/#orders?order=${encodeURIComponent(orderId)}&pay_status=success`;
  const trimmed = (configuredReturnUrl || '').trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // ignore
  }
  return fallback;
}

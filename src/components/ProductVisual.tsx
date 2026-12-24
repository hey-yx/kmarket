import { useState } from 'react';
import { apiUrl } from '../lib/api';
import type { Product } from '../types';

const GENERATED_COVERS = new Set([
  'cool-mall-complete',
  'kushi-short-drama',
  'ai-flow-knowledge-graph',
  'chat-im-module',
]);

export function getCoverUrl(product: Pick<Product, 'slug' | 'cover_url'>): string | null {
  if (product.cover_url) return apiUrl(product.cover_url);
  return GENERATED_COVERS.has(product.slug) ? apiUrl(`/covers/${product.slug}.jpg`) : null;
}

/**
 * Cohesive studio-lit miniature UI mockup covers matching the generated covers
 * for items whose AI studio render hit server capacity (503).
 */
function StudioMockupCover({ product }: { product: Product }) {
  switch (product.slug) {
    case 'paid-knowledge-ai':
      return (
        <div className="w-full h-full bg-[#f0f5f2] relative flex items-center justify-center p-5 overflow-hidden">
          <div className="w-[72%] h-[76%] rounded-xl bg-white shadow-[0_16px_36px_-10px_rgba(15,23,42,0.14)] border border-black/[0.04] p-3 flex flex-col gap-2.5 -rotate-2">
            <div className="h-[52%] rounded-lg bg-gradient-to-br from-[#065f46] to-[#10b981] flex items-center justify-center">
              <div className="w-7 h-7 rounded-full bg-white/90 flex items-center justify-center">
                <div className="w-0 h-0 border-l-[8px] border-l-[#065f46] border-y-[5px] border-y-transparent ml-0.5" />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="h-2 rounded-full bg-[#e4e4e7] w-[78%]" />
              <div className="h-2 rounded-full bg-[#f4f4f5] w-[54%]" />
              <div className="h-2 rounded-full bg-[#f4f4f5] w-[66%]" />
            </div>
          </div>
          <div className="absolute right-[10%] bottom-[16%] w-16 h-12 rounded-2xl rounded-br-sm bg-white shadow-[0_12px_28px_-8px_rgba(16,185,129,0.3)] border border-[#d1fae5] flex flex-col items-start justify-center px-2.5 gap-1.5 rotate-3">
            <div className="w-8 h-1.5 rounded-full bg-[#10b981]" />
            <div className="w-10 h-1.5 rounded-full bg-[#a7f3d0]" />
          </div>
        </div>
      );

    case 'wechat-ai-support':
      return (
        <div className="w-full h-full bg-[#eff7f3] relative flex items-center justify-center p-5 overflow-hidden">
          <div className="w-[74%] h-[72%] rounded-2xl bg-white shadow-[0_16px_36px_-10px_rgba(15,23,42,0.13)] border border-black/[0.04] p-4 flex flex-col justify-between rotate-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-[#10b981]" />
              <div className="space-y-1 flex-1">
                <div className="h-2 w-16 rounded-full bg-[#e4e4e7]" />
                <div className="h-1.5 w-10 rounded-full bg-[#f4f4f5]" />
              </div>
              <div className="w-2 h-2 rounded-full bg-[#22c55e]" />
            </div>
            <div className="space-y-2">
              <div className="h-6 w-[62%] rounded-xl rounded-bl-sm bg-[#f4f4f5]" />
              <div className="h-6 w-[70%] rounded-xl rounded-br-sm bg-[#d1fae5] ml-auto" />
              <div className="h-6 w-[50%] rounded-xl rounded-bl-sm bg-[#f4f4f5]" />
            </div>
          </div>
        </div>
      );

    case 'takeout-ordering':
      return (
        <div className="w-full h-full bg-[#f8f3ee] relative flex items-center justify-center gap-3 p-5 overflow-hidden">
          <div className="w-[34%] h-[88%] rounded-[18px] bg-white shadow-[0_16px_36px_-10px_rgba(15,23,42,0.16)] border-[3px] border-[#18181b] p-2.5 flex flex-col justify-between -rotate-3">
            <div className="space-y-2 pt-1">
              <div className="h-2 w-10 rounded-full bg-[#e4e4e7] mx-auto" />
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#fb923c] to-[#f59e0b]" />
                <div className="h-1.5 flex-1 rounded-full bg-[#e4e4e7]" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#f87171] to-[#fb923c]" />
                <div className="h-1.5 flex-1 rounded-full bg-[#e4e4e7]" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#fbbf24] to-[#fde68a]" />
                <div className="h-1.5 flex-1 rounded-full bg-[#e4e4e7]" />
              </div>
            </div>
            <div className="h-5 rounded-full bg-[#ea580c]" />
          </div>
          <div className="w-[32%] h-[62%] rounded-xl bg-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.12)] border border-black/[0.04] p-3 flex flex-col justify-between rotate-3">
            <div className="space-y-2">
              <div className="h-2 w-12 rounded-full bg-[#fed7aa]" />
              <div className="h-1.5 w-full rounded-full bg-[#f4f4f5]" />
              <div className="h-1.5 w-[80%] rounded-full bg-[#f4f4f5]" />
            </div>
            <div className="h-2 w-10 rounded-full bg-[#18181b] ml-auto" />
          </div>
        </div>
      );

    case 'secondhand-market':
      return (
        <div className="w-full h-full bg-[#f6f4ef] relative flex items-center justify-center p-5 overflow-hidden">
          <div className="grid grid-cols-2 gap-3 w-[74%] -rotate-2">
            <div className="rounded-xl bg-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.13)] p-2 space-y-2">
              <div className="h-14 rounded-lg bg-gradient-to-br from-[#e7e5e4] to-[#d6d3d1]" />
              <div className="h-1.5 w-[75%] rounded-full bg-[#d4d4d8]" />
              <div className="h-2 w-9 rounded-full bg-[#f59e0b]" />
            </div>
            <div className="rounded-xl bg-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.13)] p-2 space-y-2 translate-y-3">
              <div className="h-14 rounded-lg bg-gradient-to-br from-[#fef3c7] to-[#fde68a]" />
              <div className="h-1.5 w-[68%] rounded-full bg-[#d4d4d8]" />
              <div className="h-2 w-10 rounded-full bg-[#18181b]" />
            </div>
          </div>
        </div>
      );

    case 'ai-wallpaper-community':
      return (
        <div className="w-full h-full bg-[#f5f4f8] relative flex items-center justify-center gap-2.5 p-5 overflow-hidden">
          <div className="w-[19%] h-[72%] rounded-xl shadow-[0_12px_26px_-8px_rgba(15,23,42,0.18)] bg-gradient-to-b from-[#bae6fd] via-[#818cf8] to-[#c4b5fd] -translate-y-1" />
          <div className="w-[19%] h-[72%] rounded-xl shadow-[0_12px_26px_-8px_rgba(15,23,42,0.18)] bg-gradient-to-b from-[#fbcfe8] via-[#fda4af] to-[#fed7aa] translate-y-2" />
          <div className="w-[19%] h-[72%] rounded-xl shadow-[0_12px_26px_-8px_rgba(15,23,42,0.18)] bg-gradient-to-b from-[#bbf7d0] via-[#6ee7b7] to-[#99f6e4] -translate-y-2" />
          <div className="w-[19%] h-[72%] rounded-xl shadow-[0_12px_26px_-8px_rgba(15,23,42,0.18)] bg-gradient-to-b from-[#fde68a] via-[#fdba74] to-[#f9a8d4] translate-y-1" />
        </div>
      );

    case 'cool-admin-desktop':
    default:
      return (
        <div className="w-full h-full bg-[#f2f4f7] relative flex items-center justify-center p-5 overflow-hidden">
          <div className="w-[82%] h-[78%] rounded-xl bg-white shadow-[0_18px_40px_-12px_rgba(15,23,42,0.16)] border border-black/[0.05] overflow-hidden flex flex-col">
            <div className="h-6 bg-[#18181b] px-3 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#ef4444]" />
              <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
              <span className="w-2 h-2 rounded-full bg-[#22c55e]" />
            </div>
            <div className="flex-1 flex">
              <div className="w-[24%] bg-[#f8fafc] border-r border-[#e4e4e7] p-2.5 space-y-2">
                <div className="h-2 rounded-full bg-[#09090b] w-[80%]" />
                <div className="h-2 rounded-full bg-[#e4e4e7] w-[65%]" />
                <div className="h-2 rounded-full bg-[#e4e4e7] w-[75%]" />
                <div className="h-2 rounded-full bg-[#e4e4e7] w-[55%]" />
              </div>
              <div className="flex-1 p-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#f4f4f5]" />
                <div className="rounded-lg bg-[#eef2ff]" />
                <div className="col-span-2 rounded-lg bg-[#f8fafc] border border-[#e4e4e7]" />
              </div>
            </div>
          </div>
        </div>
      );
  }
}

export function ProductCoverImage({
  product,
  aspectClass = 'aspect-[16/10]',
  roundedClass = 'rounded-[14px]',
  hoverZoom = true,
  fit = 'contain',
}: {
  product: Product;
  aspectClass?: string;
  roundedClass?: string;
  hoverZoom?: boolean;
  fit?: 'cover' | 'contain';
}) {
  const [failed, setFailed] = useState(false);
  const src = getCoverUrl(product);

  return (
    <div
      className={`w-full ${aspectClass} ${roundedClass} overflow-hidden bg-white relative`}
      style={{ boxShadow: '0 0 0 1px rgba(0,0,0,0.04)' }}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={product.title}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`w-full h-full ${fit === 'contain' ? 'object-contain bg-[#f8f9fa]' : 'object-cover'} ${hoverZoom ? 'transition-transform duration-300 ease-out group-hover:scale-[1.03]' : ''}`}
        />
      ) : (
        <div className={`w-full h-full ${hoverZoom ? 'transition-transform duration-300 ease-out group-hover:scale-[1.03]' : ''}`}>
          <StudioMockupCover product={product} />
        </div>
      )}
    </div>
  );
}

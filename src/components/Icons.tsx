import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

export function CopyButton({
  value,
  label = '复制',
  className = '',
  dark = false,
}: {
  value: string;
  label?: string;
  className?: string;
  dark?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={label}
      title={copied ? '已复制' : label}
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
        dark
          ? 'text-[#cbd5e1] hover:bg-white/10 hover:text-white'
          : 'text-[var(--ink-secondary)] hover:bg-[var(--canvas-soft)] hover:text-[var(--ink)]'
      } ${className}`}
    >
      {copied ? (
        <Check key="ok" className="w-3.5 h-3.5 text-[#12b76a] anim-icon-swap" />
      ) : (
        <Copy key="cp" className="w-3.5 h-3.5 anim-icon-swap" />
      )}
      {label ? <span>{copied ? '已复制' : label}</span> : null}
    </button>
  );
}

export function SuccessCheckSvg({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg
      className={`anim-success-check ${className}`}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" fill="var(--ok-bg)" stroke="var(--ok)" strokeWidth="2" />
      <path
        d="M14.5 24.5L21 31L33.5 18"
        stroke="var(--ok)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

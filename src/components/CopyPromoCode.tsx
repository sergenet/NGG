'use client';

import React, { useState } from 'react';
import { Check, Copy, ShieldCheck, Clock, ExternalLink } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';

interface CopyPromoCodeProps {
  code: string;
  label?: string;
  className?: string;
  verifiedText?: string;
  expiresText?: string;
  discountText?: string;
  storeName?: string;
  storeUrl?: string;
}

export function CopyPromoCode({
  code,
  label = 'Use code',
  className = '',
  verifiedText,
  expiresText,
  discountText,
  storeName,
  storeUrl,
}: CopyPromoCodeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback if clipboard API is restricted
    }
    setCopied(true);
    trackEvent('promo_code_copy', { promo_code: code, destination: storeUrl || '' });

    if (storeUrl) {
      try {
        window.open(storeUrl, '_blank', 'noopener,noreferrer');
      } catch {
        // window.open blocked
      }
    }

    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="inline-flex items-center justify-between gap-2 rounded-xl bg-slate-900 border border-slate-700/80 p-1.5 pl-3 text-xs shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-semibold">{label}:</span>
          <span className="font-mono font-black text-amber-400 tracking-wider text-sm select-all">{code}</span>
          {discountText && (
            <span className="hidden sm:inline-flex rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/20">
              {discountText}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 px-3 py-1.5 text-xs font-black transition-all cursor-pointer active:scale-95 shrink-0 shadow-sm"
          title={`Copy code ${code}${storeUrl ? ` and open ${storeName || 'store'}` : ''}`}
          aria-label={`Copy discount code ${code}`}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-950 font-black" />
              <span className="text-emerald-950 font-black">{storeUrl ? 'Copied! Opening Store…' : 'Copied!'}</span>
            </>
          ) : (
            <>
              {storeUrl ? (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy &amp; Open Store</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
        <div className="flex flex-wrap items-center gap-2">
          {verifiedText && (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              {verifiedText}
            </span>
          )}
          {expiresText && (
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-stone-600 border border-stone-200">
              <Clock className="h-3 w-3 text-stone-500" />
              {expiresText}
            </span>
          )}
        </div>
        {storeUrl && (
          <a
            href={storeUrl}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline"
          >
            <span>Direct to {storeName || 'Store'}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}

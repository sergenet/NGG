'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const CONSENT_KEY = 'ngg_analytics_consent';
const PAID_ARRIVAL_KEY = 'ngg_paid_arrival';
const GA_SCRIPT_ID = 'ngg-ga4-script';
type Consent = 'loading' | 'unknown' | 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[][];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

/**
 * Consent mode bootstrap.
 *
 * Counts all visitors (organic, direct, social, referral, and paid) by default
 * with `analytics_storage: 'granted'`, while respecting any explicit opt-out
 * (`ngg_analytics_consent === 'denied'`). `ad_personalization` stays `'denied'`
 * so no remarketing or advertising profile is created.
 *
 * Paid-click arrivals (`gclid`/`gbraid`/`wbraid`/`dclid`/`msclkid` or paid
 * `utm_medium`) also receive `ad_storage`/`ad_user_data` for campaign
 * conversion attribution unless the visitor has opted out.
 */
const consentBootstrap = (id: string) => `
  (function () {
    var explicit = null;
    try { explicit = localStorage.getItem('${CONSENT_KEY}'); } catch (e) {}
    var denied = explicit === 'denied';
    var paid = false;
    try {
      paid = /[?&](gclid|gbraid|wbraid|dclid|msclkid)=/i.test(location.search) ||
             /[?&]utm_medium=(cpc|ppc|paid|paidsearch|display)/i.test(location.search);
      if (paid) {
        sessionStorage.setItem('${PAID_ARRIVAL_KEY}', '1');
      } else {
        paid = sessionStorage.getItem('${PAID_ARRIVAL_KEY}') === '1';
      }
    } catch (e) {}
    var analyticsGranted = !denied;
    var adGranted = !denied && (explicit === 'granted' || paid);
    window['ga-disable-${id}'] = denied;
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: analyticsGranted ? 'granted' : 'denied',
      ad_storage: adGranted ? 'granted' : 'denied',
      ad_user_data: adGranted ? 'granted' : 'denied',
      ad_personalization: 'denied',
      wait_for_update: 500
    });
    gtag('js', new Date());
    gtag('config', '${id}', { anonymize_ip: true });
  })();
`;

export default function GoogleAnalytics() {
  const [consent, setConsent] = useState<Consent>('loading');

  useEffect(() => {
    let savedConsent: Consent = 'unknown';
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      savedConsent = saved === 'granted' || saved === 'denied' ? saved : 'unknown';
    } catch {
      // Storage can be unavailable in hardened/private browser contexts.
    }
    const initialize = window.setTimeout(() => {
      setConsent(savedConsent);
      if (savedConsent === 'granted' && typeof window.gtag === 'function') {
        window.gtag('consent', 'update', {
          analytics_storage: 'granted',
          ad_storage: 'granted',
          ad_user_data: 'granted',
          ad_personalization: 'denied',
        });
      }
    }, 0);

    const reopen = () => setConsent('unknown');
    window.addEventListener('ngg:analytics-preferences', reopen);
    return () => {
      window.clearTimeout(initialize);
      window.removeEventListener('ngg:analytics-preferences', reopen);
    };
  }, []);

  if (!GA_ID) return null;

  const choose = (value: 'granted' | 'denied') => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
      if (value === 'denied') sessionStorage.removeItem(PAID_ARRIVAL_KEY);
    } catch {
      // The choice should still take effect for this page when storage fails.
    }
    window[`ga-disable-${GA_ID}`] = value === 'denied';
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: value === 'granted' ? 'granted' : 'denied',
        ad_storage: value === 'granted' ? 'granted' : 'denied',
        ad_user_data: value === 'granted' ? 'granted' : 'denied',
        ad_personalization: 'denied',
      });
    }
    setConsent(value);
  };

  return (
    <>
      {/* Google Consent Mode v2 Default Initialization */}
      <Script id="ngg-consent-mode-init" strategy="afterInteractive">
        {consentBootstrap(GA_ID)}
      </Script>

      {/* Loaded for every visitor: opt-out analytics unless explicitly denied. */}
      <Script
        id={GA_SCRIPT_ID}
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />

      {consent === 'unknown' && (
        <aside
          className="fixed inset-x-4 bottom-4 z-[120] mx-auto max-w-2xl rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl"
          aria-label="Analytics preferences"
        >
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 text-sm leading-6 text-slate-700">
              We use privacy-conscious analytics to understand which guides and retailer links are useful —
              no advertising profiles are created by this site.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => choose('granted')} className="button-primary px-4 py-2 text-sm">
                OK
              </button>
              <button type="button" onClick={() => choose('denied')} className="button-secondary px-4 py-2 text-sm">
                Turn off analytics
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}

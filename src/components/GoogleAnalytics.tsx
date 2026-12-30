'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { isAutomatedTraffic, needsRegionalOptIn } from '@/lib/analytics';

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
 * Skips headless/automated crawlers and prerendered tabs. Inside EEA/UK/CH,
 * requires opt-in consent before setting analytics cookies; elsewhere counts
 * human visitors by default unless explicitly opted out.
 */
const consentBootstrap = (id: string, analyticsGrantedByDefault: boolean) => `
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
    var analyticsGranted = !denied && (${analyticsGrantedByDefault ? 'true' : "explicit === 'granted'"});
    var adGranted = !denied && (explicit === 'granted' || (${analyticsGrantedByDefault ? 'paid' : 'false'}));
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
  const [allowTrackingScripts, setAllowTrackingScripts] = useState(false);
  const [regionalOptIn, setRegionalOptIn] = useState(false);

  useEffect(() => {
    const automated = isAutomatedTraffic();
    const isEea = needsRegionalOptIn();
    let savedConsent: Consent = 'unknown';
    try {
      const saved = localStorage.getItem(CONSENT_KEY);
      savedConsent = saved === 'granted' || saved === 'denied' ? saved : 'unknown';
    } catch {
      // Storage can be unavailable in hardened/private browser contexts.
    }

    const activate = () => {
      setRegionalOptIn(isEea);
      setAllowTrackingScripts(!isAutomatedTraffic());
      setConsent(savedConsent);
      if (savedConsent === 'granted' && typeof window.gtag === 'function') {
        window.gtag('consent', 'update', {
          analytics_storage: 'granted',
          ad_storage: 'granted',
          ad_user_data: 'granted',
          ad_personalization: 'denied',
        });
      }
    };

    const docWithPrerender = document as Document & { prerendering?: boolean };
    let fired = false;
    let fallbackTimer: number | null = null;
    const events = ['pointerdown', 'pointermove', 'touchstart', 'scroll', 'keydown'] as const;

    const cleanupHumanWait = () => {
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      for (const ev of events) window.removeEventListener(ev, onHuman, true);
      document.removeEventListener('visibilitychange', onVisibility);
    };

    const onHuman = () => {
      if (fired || (document.visibilityState && document.visibilityState !== 'visible')) return;
      fired = true;
      cleanupHumanWait();
      activate();
    };

    const scheduleFallback = () => {
      if (fired || fallbackTimer !== null || (document.visibilityState && document.visibilityState !== 'visible')) return;
      fallbackTimer = window.setTimeout(onHuman, 4000);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') scheduleFallback();
      else if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const beginHumanWait = () => {
      if (isAutomatedTraffic()) {
        setConsent(savedConsent);
        return;
      }
      setConsent(savedConsent);
      for (const ev of events) window.addEventListener(ev, onHuman, { passive: true, capture: true });
      document.addEventListener('visibilitychange', onVisibility);
      scheduleFallback();
    };

    if (docWithPrerender.prerendering === true || String(docWithPrerender.visibilityState) === 'prerender') {
      document.addEventListener('prerenderingchange', beginHumanWait, { once: true });
      return () => {
        document.removeEventListener('prerenderingchange', beginHumanWait);
        cleanupHumanWait();
      };
    }

    const initialize = window.setTimeout(() => {
      if (!automated) beginHumanWait();
      else setConsent(savedConsent);
    }, 0);

    const reopen = () => setConsent('unknown');
    window.addEventListener('ngg:analytics-preferences', reopen);
    return () => {
      window.clearTimeout(initialize);
      cleanupHumanWait();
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
      {allowTrackingScripts && (
        <>
          {/* Google Consent Mode v2 Default Initialization */}
          <Script id="ngg-consent-mode-init" strategy="afterInteractive">
            {consentBootstrap(GA_ID, !regionalOptIn)}
          </Script>

          {/* Loaded only for human sessions; EEA/UK/CH defaults to denied until Accept. */}
          <Script
            id={GA_SCRIPT_ID}
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            strategy="afterInteractive"
          />
        </>
      )}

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

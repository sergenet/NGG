type EventParams = Record<string, string | number | boolean | null | undefined>

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

const CONSENT_KEY = 'ngg_analytics_consent'
const CAMPAIGN_KEY = 'ngg_campaign'
const COLLECTOR_URL = '/control-room/event'

const BOT_UA_RE =
  /bot\b|crawler|spider|slurp|headlesschrome|lighthouse|pagespeed|phantomjs|playwright|puppeteer|bingpreview|facebookexternalhit|yandex|baiduspider|ahrefsbot|semrushbot|mj12bot|dotbot|gptbot|claudebot|perplexitybot|bytespider|ccbot|applebot|amazonbot|oai-searchbot|duckduckbot|petalbot|dataforseo|scrapy|curl\/|wget\/|python-requests|go-http-client|axios\//i

const CONSENT_MESSAGE_TIMEZONES = new Set([
  'Europe/Amsterdam', 'Europe/Athens', 'Europe/Berlin', 'Europe/Bratislava',
  'Europe/Brussels', 'Europe/Bucharest', 'Europe/Budapest', 'Europe/Busingen',
  'Europe/Copenhagen', 'Europe/Dublin', 'Europe/Helsinki', 'Europe/Lisbon',
  'Europe/Ljubljana', 'Europe/Luxembourg', 'Europe/Madrid', 'Europe/Malta',
  'Europe/Mariehamn', 'Europe/Nicosia', 'Europe/Paris', 'Europe/Prague',
  'Europe/Riga', 'Europe/Rome', 'Europe/Sofia', 'Europe/Stockholm',
  'Europe/Tallinn', 'Europe/Vienna', 'Europe/Vilnius', 'Europe/Warsaw',
  'Europe/Zagreb', 'Europe/Oslo', 'Europe/Reykjavik', 'Europe/Vaduz',
  'Arctic/Longyearbyen', 'Europe/London', 'Europe/Belfast', 'Europe/Gibraltar',
  'Europe/Guernsey', 'Europe/Isle_of_Man', 'Europe/Jersey', 'Europe/Zurich',
  'Africa/Ceuta', 'Atlantic/Azores', 'Atlantic/Canary', 'Atlantic/Madeira',
])

const GA4_RESERVED_ATTRIBUTION_KEYS = new Set(['source', 'medium', 'campaign'])

export function isAutomatedTraffic(): boolean {
  if (typeof navigator === 'undefined') return false
  try {
    if (navigator.webdriver === true) return true
    if (navigator.userAgent && BOT_UA_RE.test(navigator.userAgent)) return true
    if (typeof document !== 'undefined') {
      const doc = document as Document & { prerendering?: boolean }
      if (doc.prerendering === true || String(doc.visibilityState) === 'prerender') return true
    }
    if (typeof window !== 'undefined' && window.screen) {
      const sw = window.screen.width
      const sh = window.screen.height
      if ((sw === 1280 && sh === 1200) || (sw === 1600 && sh === 1600) || (sw === 1280 && sh === 1280)) return true
      if (sw === 375 && sh === 812 && navigator.maxTouchPoints === 0) return true
    }
  } catch {
    return false
  }
  return false
}

export function needsRegionalOptIn(): boolean {
  if (typeof Intl === 'undefined') return false
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    return Boolean(tz && CONSENT_MESSAGE_TIMEZONES.has(tz))
  } catch {
    return false
  }
}

export type Campaign = {
  source: string
  medium: string
  campaign: string
  content: string
  term: string
}

/**
 * Skips automated/headless traffic; requires explicit opt-in inside EEA/UK/CH;
 * elsewhere counts human visitors by default unless explicitly opted out.
 */
export function hasAnalyticsConsent(): boolean {
  if (isAutomatedTraffic()) return false
  try {
    const stored = localStorage.getItem(CONSENT_KEY)
    if (needsRegionalOptIn()) return stored === 'granted'
    return stored !== 'denied'
  } catch {
    return !needsRegionalOptIn()
  }
}

/**
 * Campaign attribution comes from the URL, not from the referrer.
 *
 * A Google Ads click arrives with a google.com referrer exactly like an organic
 * result, so the referrer cannot separate paid from free traffic. The utm
 * parameters on the landing URL can. They are stored for the session so that an
 * internal page view — or a click on a second page — does not forget which
 * campaign paid for the visit.
 *
 * Auto-tagging is the fallback: if Google rewrites an ad click to carry `gclid`
 * instead of utm parameters, the click is still recorded as paid rather than
 * silently labelled organic. The identifier itself is never stored.
 */
const CAMPAIGN_KEYS: Array<keyof Campaign> = ['source', 'medium', 'campaign', 'content', 'term']

const PAID_CLICK_ID = /^(gclid|gbraid|wbraid|dclid|msclkid)$/

const clean = (value: string | null): string =>
  (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .slice(0, 60)
    .replace(/^[-.]+|[-.]+$/g, '')

function readStoredCampaign(): Campaign | null {
  try {
    const raw = sessionStorage.getItem(CAMPAIGN_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Campaign>
    const campaign: Campaign = {
      source: clean(parsed.source ?? ''),
      medium: clean(parsed.medium ?? ''),
      campaign: clean(parsed.campaign ?? ''),
      content: clean(parsed.content ?? ''),
      term: clean(parsed.term ?? ''),
    }
    return campaign.source || campaign.medium ? campaign : null
  } catch {
    return null
  }
}

function detectCampaign(): Campaign | null {
  try {
    const params = new URLSearchParams(window.location.search)
    const campaign = {} as Campaign
    for (const key of CAMPAIGN_KEYS) campaign[key] = clean(params.get(`utm_${key}`))

    const untagged = !campaign.source && !campaign.medium
    if (untagged) {
      const autoTagged = [...params.keys()].some((key) => PAID_CLICK_ID.test(key))
      if (!autoTagged) return readStoredCampaign()
      campaign.source = 'google'
      campaign.medium = 'cpc-auto'
      campaign.campaign = 'autotagged'
    }

    if (campaign.source || campaign.medium) {
      try {
        sessionStorage.setItem(CAMPAIGN_KEY, JSON.stringify(campaign))
      } catch {
        // Private mode: the campaign applies to this page view only.
      }
      return campaign
    }
    return readStoredCampaign()
  } catch {
    return readStoredCampaign()
  }
}

/**
 * sendBeacon can be unavailable or reject the payload; tracking must never break
 * the page.
 */
function postEvent(type: string, extra: Record<string, unknown> = {}): void {
  try {
    const campaign = detectCampaign()
    const payload: Record<string, unknown> = {
      type,
      path: location.pathname,
      referrer: document.referrer,
      ...extra,
    }
    if (campaign) payload.campaign = campaign
    const body = new Blob([JSON.stringify(payload)], { type: 'application/json' })
    navigator.sendBeacon(COLLECTOR_URL, body)
  } catch {
    // The click or page view itself must still succeed.
  }
}

export function trackPageView(): void {
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) return
  postEvent('page_view')
}

export function trackEvent(name: string, params: EventParams = {}): void {
  if (typeof window === "undefined" || isAutomatedTraffic()) return
  if (typeof window.gtag === "function") {
    const safeParams: EventParams = {}
    for (const [key, value] of Object.entries(params)) {
      safeParams[GA4_RESERVED_ATTRIBUTION_KEYS.has(key) ? `event_${key}` : key] = value
    }
    window.gtag("event", name, safeParams)
  }
  const type = ({ affiliate_click: 'retailer_click', file_download: 'checklist_download', newsletter_signup_attempt: 'newsletter_attempt' } as Record<string, string>)[name]
  if (!type || !hasAnalyticsConsent()) return
  // The outbound click is the campaign's conversion. It carries the placement
  // that produced it so hero, mid-page and footer CTAs can be told apart.
  const placement = typeof params.placement === 'string' ? clean(params.placement) : ''
  postEvent(type, placement ? { placement } : {})
}

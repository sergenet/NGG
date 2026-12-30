export interface VendorDeal {
  name: string;
  category: string;
  headline: string;
  offerDetails: string;
  promoCode?: string;
  discountText?: string;
  verifiedDate?: string;
  validThrough?: string;
  expiresLabel?: string;
  saleWindow: string;
  badge: string;
  badgeColor: string;
  shopHref: string;
  directAffiliateUrl: string;
  featuredProductId: string;
}

export const vendorsWithDeals: VendorDeal[] = [
  {
    name: 'DealGenius',
    category: 'Home Gadgets & Everyday Tools',
    headline: 'Direct Clearance Up to 70% Off',
    offerDetails:
      'Massive clearance markdowns on kitchen electrics, rolling BBQ grill baskets, 4.2-gal portable mini washers, digital food scales, and 750 LED holiday lights.',
    verifiedDate: 'Verified Active · Nov 2026',
    validThrough: '2026-12-31',
    expiresLabel: 'Expires Dec 31, 2026',
    saleWindow: 'Holiday Season 2026',
    badge: 'Up to 70% Off Clearance',
    badgeColor: 'bg-amber-600 text-white',
    shopHref: '/shop/all?brand=DealGenius',
    directAffiliateUrl: 'https://www.awin1.com/cread.php?awinmid=122504&awinaffid=2913559&ued=https%3A%2F%2Fwww.dealgenius.com%2F',
    featuredProductId: 'P-AW-DG-ROLLING-GRILL-BASKET',
  },
  {
    name: 'Plunge Chill',
    category: 'Cold Plunge & Athletic Recovery',
    headline: 'Factory-Direct Cold Therapy Systems',
    offerDetails:
      'Commercial 1HP & 0.6HP indoor/outdoor water chillers paired with 120-gallon insulated immersion tubs. Real 36°F cold exposure without ice bag runs.',
    verifiedDate: 'Verified Active · Nov 2026',
    validThrough: '2026-12-31',
    expiresLabel: 'Expires Dec 31, 2026',
    saleWindow: 'Holiday Special 2026',
    badge: 'Factory Direct Pricing',
    badgeColor: 'bg-cyan-600 text-white',
    shopHref: '/cold-plunge/',
    directAffiliateUrl: 'https://www.awin1.com/cread.php?awinmid=122418&awinaffid=2913559&ued=https%3A%2F%2Fplungechill.com%2Fproducts%2F1hp-cold-plunge-chiller-tub-plus',
    featuredProductId: 'P-AW-PLUNGE-CHILL-POD',
  },
  {
    name: 'PersonalHour',
    category: 'Home Studio Fitness & Pilates',
    headline: 'Studio-Quality Foldable Pilates Reformers',
    offerDetails:
      'Factory direct pricing on foldable wooden and aluminum home Pilates reformers (Janet Elite Plus, Nour Advanced, Nano Elite) with free sitting box and jumpboard packages.',
    verifiedDate: 'Verified Active · Nov 2026',
    validThrough: '2026-12-31',
    expiresLabel: 'Expires Dec 31, 2026',
    saleWindow: 'Holiday Season 2026',
    badge: 'Direct Studio Pricing',
    badgeColor: 'bg-indigo-600 text-white',
    shopHref: '/shop/all?brand=PersonalHour',
    directAffiliateUrl: 'https://www.awin1.com/cread.php?awinmid=96347&awinaffid=2913559&ued=https%3A%2F%2Fpersonalhour.com%2F',
    featuredProductId: 'P-AW-PERSONALHOUR-JANET-PLUS',
  },
  {
    name: 'Tornado',
    category: "Men's Luxury Chronographs & Automatic Watches",
    headline: 'Pilot & Diver Timepieces Under $300',
    offerDetails:
      'Skeleton automatic mechanical watches and high-precision chronograph watches with scratch-proof sapphire crystal and 100m water resistance at direct partner rates.',
    verifiedDate: 'Verified Active · Nov 2026',
    validThrough: '2026-12-31',
    expiresLabel: 'Expires Dec 31, 2026',
    saleWindow: 'Holiday Season 2026',
    badge: 'Under $300 Luxury Spec',
    badgeColor: 'bg-slate-800 text-white',
    shopHref: '/shop/all?brand=Tornado',
    directAffiliateUrl: 'https://www.awin1.com/cread.php?awinmid=129777&awinaffid=2913559&ued=https%3A%2F%2Ftornado.store%2F',
    featuredProductId: 'P-AW-TORNADO-LUMINA-CHRONOSPHERE',
  },
  {
    name: 'GRABO',
    category: 'Heavy-Duty Power Tools & Lifters',
    headline: 'Smart Electric Vacuum Suction Lifters',
    offerDetails:
      'Heavy-duty electric suction cups for large tiles, glass panels, stone countertops, and drywall. Digital pressure sensors and 375+ lb load capacities at factory rates.',
    verifiedDate: 'Verified Active · Nov 2026',
    validThrough: '2026-12-31',
    expiresLabel: 'Expires Dec 31, 2026',
    saleWindow: 'Holiday Season 2026',
    badge: 'Pro Contractor Direct',
    badgeColor: 'bg-orange-600 text-white',
    shopHref: '/shop/all?brand=GRABO',
    directAffiliateUrl: 'https://www.awin1.com/cread.php?awinmid=129497&awinaffid=2913559&ued=https%3A%2F%2Forder.grabo.com%2F',
    featuredProductId: 'P-AW-GRABO-PRO-20',
  },
  {
    name: 'SKILHUNT',
    category: 'Everyday Carry & Tactical Lighting',
    headline: 'Multi-Spectrum RGB & UV LED Flashlights',
    offerDetails:
      'Direct manufacturer discounts on MiX-7 Gen 2 (White, Red, Green, Blue, UV 365nm) and H04 RC magnetic rechargeable EDC lights and headlamps.',
    verifiedDate: 'Verified Active · Nov 2026',
    validThrough: '2026-12-31',
    expiresLabel: 'Expires Dec 31, 2026',
    saleWindow: 'Holiday Season 2026',
    badge: 'Tactical EDC Deals',
    badgeColor: 'bg-emerald-700 text-white',
    shopHref: '/shop/all?brand=SKILHUNT',
    directAffiliateUrl: 'https://www.awin1.com/cread.php?awinmid=37130&awinaffid=2913559&ued=https%3A%2F%2Fwww.skilhunt.com%2F',
    featuredProductId: 'P-AW-SKILHUNT-MIX7-GEN2',
  },
];

export function isDealActive(deal: VendorDeal, now = new Date()): boolean {
  if (!deal.validThrough) return true;
  const expiry = new Date(`${deal.validThrough}T23:59:59Z`);
  return now.getTime() <= expiry.getTime();
}

export function getActiveDeals(now = new Date()): VendorDeal[] {
  return vendorsWithDeals.filter((deal) => isDealActive(deal, now));
}

export function getVerificationBadgeText(deal: VendorDeal, now = new Date()): string {
  if (!isDealActive(deal, now)) {
    return 'Offer Expired';
  }
  const monthName = now.toLocaleString('en-US', { month: 'short' });
  const year = now.getFullYear();
  return `Verified Active · ${monthName} ${year}`;
}

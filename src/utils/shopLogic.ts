import { Currency, CartItem, Product, Order, PaymentMethod } from '../types';

export const CURRENCY_RATES: Record<Currency, { rate: number; symbol: string; prefix: boolean }> = {
  BDT: { rate: 120.0, symbol: '৳', prefix: true },
  USD: { rate: 1.0, symbol: '$', prefix: true },
  EUR: { rate: 0.92, symbol: '€', prefix: true },
  GBP: { rate: 0.79, symbol: '£', prefix: true },
  JPY: { rate: 154.0, symbol: '¥', prefix: true },
};

export interface PaymentMethodMeta {
  id: PaymentMethod;
  label: string;
  shortLabel: string;
  description: string;
  requiresMfs: boolean;
  requiresCard: boolean;
  merchantHint?: string;
  accentClass: string;
}

export const PAYMENT_METHODS: PaymentMethodMeta[] = [
  {
    id: 'cod',
    label: 'Cash on Delivery (COD)',
    shortLabel: 'Cash on Delivery',
    description: 'Pay in cash when our rider delivers to your doorstep anywhere in Bangladesh.',
    requiresMfs: false,
    requiresCard: false,
    accentClass: 'text-emerald-300 border-emerald-400/50 bg-emerald-950/40',
  },
  {
    id: 'bkash',
    label: 'bKash',
    shortLabel: 'bKash MFS',
    description: 'Send Money or Merchant Pay via bKash app & enter your TrxID.',
    requiresMfs: true,
    requiresCard: false,
    merchantHint: 'bKash Personal / Merchant: 01700-000804 · Reference: KALMA',
    accentClass: 'text-pink-300 border-pink-400/50 bg-pink-950/35',
  },
  {
    id: 'nagad',
    label: 'Nagad (নগদ)',
    shortLabel: 'Nagad MFS',
    description: 'Instant payment via Nagad mobile wallet with TrxID verification.',
    requiresMfs: true,
    requiresCard: false,
    merchantHint: 'Nagad Personal / Merchant: 01700-000804 · Reference: KALMA',
    accentClass: 'text-orange-300 border-orange-400/50 bg-orange-950/35',
  },
  {
    id: 'rocket',
    label: 'Rocket (DBBL)',
    shortLabel: 'Rocket MFS',
    description: 'Dutch-Bangla Bank Rocket mobile wallet transfer.',
    requiresMfs: true,
    requiresCard: false,
    merchantHint: 'Rocket Account: 01700-000804-9 · Reference: KALMA',
    accentClass: 'text-purple-300 border-purple-400/50 bg-purple-950/35',
  },
  {
    id: 'upay',
    label: 'Upay',
    shortLabel: 'Upay MFS',
    description: 'UCB Fintech Upay instant wallet transfer.',
    requiresMfs: true,
    requiresCard: false,
    merchantHint: 'Upay Wallet: 01700-000804 · Reference: KALMA',
    accentClass: 'text-sky-300 border-sky-400/50 bg-sky-950/35',
  },
  {
    id: 'card',
    label: 'Credit / Debit Card (Optional)',
    shortLabel: 'Card Payment',
    description: 'Visa · Mastercard · AMEX · NexusPay',
    requiresMfs: false,
    requiresCard: true,
    accentClass: 'text-white border-white/40 bg-white/10',
  },
];

export function isValidBangladeshPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '').replace(/^\+?880/, '0');
  return /^01[3-9]\d{8,9}$/.test(cleaned);
}

export function normalizeBangladeshPhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, '').replace(/^\+?880/, '0');
}

export function maskAccountForTracking(raw: string): string {
  const clean = raw.replace(/\s+/g, '');
  if (!clean) return '';
  if (clean.length <= 4) return `•••• ${clean}`;
  if (clean.startsWith('01') && clean.length >= 10) {
    return `${clean.slice(0, 3)}••••${clean.slice(-4)}`;
  }
  return `•••• ${clean.slice(-4)}`;
}

export function calculateBangladeshShippingUSD(
  zilla: string,
  shippingMethod: string,
  subtotalUSD: number,
  country: string = 'Bangladesh'
): number {
  if (subtotalUSD <= 0) return 0;
  // Complimentary shipping above $250 (~৳30,000) unless priority express chosen
  if (shippingMethod === 'priority-courier') {
    return country === 'Bangladesh' ? 2.5 : 15; // ৳300 inside BD
  }
  if (subtotalUSD >= FREE_SHIPPING_THRESHOLD_USD) {
    return 0;
  }
  if (country !== 'Bangladesh') {
    return STANDARD_SHIPPING_FEE_USD;
  }
  const cleanZilla = zilla.trim();
  if (cleanZilla === 'Dhaka') {
    return 0.67; // ৳80 inside Dhaka
  }
  return 1.25; // ৳150 nationwide (all 63 other Zillas)
}

export function convertPrice(amountUSD: number, currency: Currency): number {
  const rate = CURRENCY_RATES[currency].rate;
  if (currency === 'JPY' || currency === 'BDT') {
    return Math.round(amountUSD * rate);
  }
  return Math.round(amountUSD * rate * 100) / 100;
}

export function formatCurrency(amountUSD: number, currency: Currency): string {
  const config = CURRENCY_RATES[currency];
  const converted = convertPrice(amountUSD, currency);

  if (currency === 'JPY' || currency === 'BDT') {
    return `${config.symbol}${converted.toLocaleString('en-US')}`;
  }
  return `${config.symbol}${converted.toFixed(2)}`;
}

export interface CartCalculationResult {
  itemCount: number;
  subtotalUSD: number;
  discountUSD: number;
  shippingUSD: number;
  totalUSD: number;
  freeShippingProgress: number; // 0 to 100 percentage
  amountToFreeShippingUSD: number;
}

export const FREE_SHIPPING_THRESHOLD_USD = 250;
export const STANDARD_SHIPPING_FEE_USD = 25;

export function calculateCartTotals(
  items: CartItem[],
  discountPercent: number = 0,
  freeShippingThreshold = FREE_SHIPPING_THRESHOLD_USD
): CartCalculationResult {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalUSD = items.reduce((sum, item) => sum + item.product.priceUSD * item.quantity, 0);

  const discountUSD = Math.round((subtotalUSD * (discountPercent / 100)) * 100) / 100;
  const taxableSubtotal = Math.max(0, subtotalUSD - discountUSD);

  const qualifiesForFreeShipping = taxableSubtotal >= freeShippingThreshold;
  const shippingUSD = items.length === 0 ? 0 : qualifiesForFreeShipping ? 0 : STANDARD_SHIPPING_FEE_USD;

  const totalUSD = Math.max(0, taxableSubtotal + shippingUSD);

  const amountToFreeShippingUSD = Math.max(0, freeShippingThreshold - taxableSubtotal);
  const freeShippingProgress = Math.min(100, Math.round((taxableSubtotal / freeShippingThreshold) * 100));

  return {
    itemCount,
    subtotalUSD,
    discountUSD,
    shippingUSD,
    totalUSD,
    freeShippingProgress,
    amountToFreeShippingUSD,
  };
}

export const KNOWN_PROMO_CODES: Record<string, number> = {
  KALMA10: 10,
  OBSIDIAN15: 15,
  VIP20: 20,
  DROP04: 10,
};

export function validatePromoCode(rawCode: string): { valid: boolean; discountPercent: number; message: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, discountPercent: 0, message: 'Please enter a code.' };
  }
  if (KNOWN_PROMO_CODES[code]) {
    return {
      valid: true,
      discountPercent: KNOWN_PROMO_CODES[code],
      message: `${KNOWN_PROMO_CODES[code]}% voucher applied successfully.`,
    };
  }
  return {
    valid: false,
    discountPercent: 0,
    message: 'Invalid promo code. Try "KALMA10" or "OBSIDIAN15".',
  };
}

export function filterProducts(
  products: Product[],
  options: {
    category?: string;
    searchQuery?: string;
    sortBy?: 'featured' | 'price-asc' | 'price-desc' | 'newest';
  }
): Product[] {
  let result = [...products];

  if (options.category && options.category !== 'All') {
    result = result.filter(p => p.category === options.category);
  }

  if (options.searchQuery && options.searchQuery.trim()) {
    const q = options.searchQuery.toLowerCase().trim();
    result = result.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q)
    );
  }

  if (options.sortBy) {
    switch (options.sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.priceUSD - b.priceUSD);
        break;
      case 'price-desc':
        result.sort((a, b) => b.priceUSD - a.priceUSD);
        break;
      case 'newest':
        result.sort((a, b) => (b.isNewDrop ? 1 : 0) - (a.isNewDrop ? 1 : 0));
        break;
      case 'featured':
      default:
        // maintain default sequence
        break;
    }
  }

  return result;
}

export function validateOperatorPasscode(code: string): boolean {
  return code.trim() === '0804';
}

export function updateOrderStatus(
  orders: Order[],
  orderId: string,
  newStatus: Order['status']
): Order[] {
  return orders.map((order) => {
    if (order.orderId === orderId) {
      return { ...order, status: newStatus };
    }
    return order;
  });
}

export function findOrderByReference(orders: Order[], query: string): Order | undefined {
  if (!query || !query.trim()) return undefined;
  const clean = query.trim().toUpperCase().replace(/[\s#]/g, '');
  
  return orders.find((o) => {
    const oId = o.orderId.toUpperCase().replace(/[\s#]/g, '');
    const tNum = o.trackingNumber.toUpperCase().replace(/[\s#-]/g, '');
    const cleanWithoutHyphen = clean.replace(/[-]/g, '');
    return oId === clean || oId === `KLM-${clean}` || tNum === cleanWithoutHyphen || o.trackingNumber.toUpperCase() === clean;
  });
}

export interface OrderProgressStageInfo {
  stage: number;
  percent: number;
  label: string;
  detail: string;
  stepName: string;
  isCancelled: boolean;
}

export function getOrderProgressStage(status: Order['status']): OrderProgressStageInfo {
  switch (status) {
    case 'Confirmed':
      return {
        stage: 0,
        percent: 25,
        label: 'ALLOCATION CONFIRMED',
        stepName: 'Batch Reserved',
        detail: 'Cryptographic batch allocation verified. Garment patterns assigned to atelier queue.',
        isCancelled: false,
      };
    case 'In Production':
      return {
        stage: 1,
        percent: 55,
        label: 'IN PRODUCTION',
        stepName: 'Atelier Tailoring',
        detail: 'Hand-tailoring in progress. Loopwheel textile cutting, ultrasonic seam welding & biometric articulation underway.',
        isCancelled: false,
      };
    case 'Dispatched':
      return {
        stage: 2,
        percent: 85,
        label: 'DISPATCHED EN ROUTE',
        stepName: 'International Transit',
        detail: 'Secured inside climate-stabilized courier casket. Transiting via DHL Express Air Cargo with active telemetry.',
        isCancelled: false,
      };
    case 'Delivered':
      return {
        stage: 3,
        percent: 100,
        label: 'DROP SECURED & DELIVERED',
        stepName: 'Destination Drop Confirmed',
        detail: 'Package physically delivered and signed for at recipient destination coordinates.',
        isCancelled: false,
      };
    case 'Cancelled':
    default:
      return {
        stage: -1,
        percent: 0,
        label: 'ALLOCATION REVERSED',
        stepName: 'Voided Protocol',
        detail: 'This allocation was decommissioned and released back to archival stock.',
        isCancelled: true,
      };
  }
}

export function calculateDashboardStats(orders: Order[], products: Product[]) {
  const totalRevenueUSD = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalUSD, 0);

  const activeOrdersCount = orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled').length;
  const inStockCount = products.filter((p) => p.inStock).length;

  return {
    totalRevenueUSD,
    orderCount: orders.length,
    activeOrdersCount,
    inStockProducts: inStockCount,
    totalProducts: products.length,
    averageOrderValueUSD: orders.length > 0 ? Math.round(totalRevenueUSD / orders.length) : 0,
  };
}


import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  convertPrice,
  calculateCartTotals,
  calculateBangladeshShippingUSD,
  isValidBangladeshPhone,
  validatePromoCode,
  filterProducts,
  validateOperatorPasscode,
  updateOrderStatus,
  findOrderByReference,
  getOrderProgressStage,
  FREE_SHIPPING_THRESHOLD_USD,
} from './shopLogic';
import { ALL_BANGLADESH_ZILLAS } from '../data/bangladeshLocations';
import { Product, CartItem, Order } from '../types';

const mockProduct: Product = {
  id: 'prod-1',
  name: 'Vortex Modular Parka',
  category: 'Outerwear',
  tagline: 'Technical trench coat',
  priceUSD: 420,
  image: '/test.jpg',
  gallery: ['/test.jpg'],
  colors: [{ name: 'Obsidian', hex: '#000000' }],
  sizes: ['M', 'L'],
  description: 'Waterproof avant-garde outerwear',
  fabric: 'Japanese Ventile Cotton',
  gsm: 480,
  origin: 'Osaka, Japan',
  care: ['Dry clean only'],
  silhouette: 'Oversized structured',
  inStock: true,
  isNewDrop: true,
};

const mockProduct2: Product = {
  id: 'prod-2',
  name: 'Kage Heavyweight Hoodie',
  category: 'Heavyweight Fleece',
  tagline: '500GSM Loopback fleece',
  priceUSD: 180,
  image: '/test2.jpg',
  gallery: ['/test2.jpg'],
  colors: [{ name: 'Forest Jade', hex: '#16382b' }],
  sizes: ['S', 'M', 'L'],
  description: 'Heavyweight drop shoulder fleece',
  fabric: '500GSM Loopback Cotton',
  gsm: 500,
  origin: 'Wakayama, Japan',
  care: ['Machine wash cold'],
  silhouette: 'Boxy drop shoulder',
  inStock: true,
  isNewDrop: false,
};

test('formatCurrency formats BDT, USD, EUR, GBP and JPY correctly', () => {
  assert.equal(formatCurrency(100, 'BDT'), '৳12,000');
  assert.equal(formatCurrency(100, 'USD'), '$100.00');
  assert.equal(formatCurrency(100, 'EUR'), '€92.00');
  assert.equal(formatCurrency(100, 'GBP'), '£79.00');
  assert.equal(formatCurrency(100, 'JPY'), '¥15,400');
});

test('Bangladesh catalog includes all 64 unique Zillas and valid BD phone/shipping rules', () => {
  assert.equal(ALL_BANGLADESH_ZILLAS.length, 64);
  assert.equal(new Set(ALL_BANGLADESH_ZILLAS).size, 64);
  assert.equal(isValidBangladeshPhone('01712345678'), true);
  assert.equal(isValidBangladeshPhone('+8801812345678'), true);
  assert.equal(isValidBangladeshPhone('12345'), false);
  assert.equal(formatCurrency(calculateBangladeshShippingUSD('Dhaka', 'steadfast-standard', 100), 'BDT'), '৳80');
  assert.equal(formatCurrency(calculateBangladeshShippingUSD('Chattogram', 'steadfast-standard', 100), 'BDT'), '৳150');
  assert.equal(formatCurrency(calculateBangladeshShippingUSD('Sylhet', 'priority-courier', 100), 'BDT'), '৳300');
});

test('calculateCartTotals handles empty cart', () => {
  const result = calculateCartTotals([], 0);
  assert.equal(result.itemCount, 0);
  assert.equal(result.subtotalUSD, 0);
  assert.equal(result.shippingUSD, 0);
  assert.equal(result.totalUSD, 0);
  assert.equal(result.freeShippingProgress, 0);
});

test('calculateCartTotals applies standard shipping when below threshold', () => {
  const items: CartItem[] = [
    {
      id: 'prod-2-Forest Jade-M',
      product: mockProduct2,
      selectedColor: 'Forest Jade',
      selectedSize: 'M',
      quantity: 1,
    },
  ];

  const result = calculateCartTotals(items, 0);
  assert.equal(result.subtotalUSD, 180);
  assert.equal(result.shippingUSD, 25);
  assert.equal(result.totalUSD, 205);
  assert.equal(result.amountToFreeShippingUSD, 70);
  assert.equal(result.freeShippingProgress, Math.round((180 / FREE_SHIPPING_THRESHOLD_USD) * 100));
});

test('calculateCartTotals qualifies for free shipping when above threshold', () => {
  const items: CartItem[] = [
    {
      id: 'prod-1-Obsidian-L',
      product: mockProduct,
      selectedColor: 'Obsidian',
      selectedSize: 'L',
      quantity: 1,
    },
  ];

  const result = calculateCartTotals(items, 0);
  assert.equal(result.subtotalUSD, 420);
  assert.equal(result.shippingUSD, 0);
  assert.equal(result.totalUSD, 420);
  assert.equal(result.amountToFreeShippingUSD, 0);
  assert.equal(result.freeShippingProgress, 100);
});

test('calculateCartTotals applies promo code discount percentage accurately', () => {
  const items: CartItem[] = [
    {
      id: 'prod-1-Obsidian-L',
      product: mockProduct,
      selectedColor: 'Obsidian',
      selectedSize: 'L',
      quantity: 1,
    },
  ];

  // 10% discount on 420 = 42. Total = 378 (still above 250 -> free shipping)
  const result = calculateCartTotals(items, 10);
  assert.equal(result.discountUSD, 42);
  assert.equal(result.totalUSD, 378);
});

test('validatePromoCode accepts valid codes and rejects invalid ones', () => {
  assert.equal(validatePromoCode('kalma10').valid, true);
  assert.equal(validatePromoCode('kalma10').discountPercent, 10);
  assert.equal(validatePromoCode('OBSIDIAN15').valid, true);
  assert.equal(validatePromoCode('OBSIDIAN15').discountPercent, 15);
  assert.equal(validatePromoCode('INVALID').valid, false);
});

test('filterProducts filters by category and search queries correctly', () => {
  const products = [mockProduct, mockProduct2];
  
  const outer = filterProducts(products, { category: 'Outerwear' });
  assert.equal(outer.length, 1);
  assert.equal(outer[0].name, 'Vortex Modular Parka');

  const searched = filterProducts(products, { searchQuery: 'fleece' });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].name, 'Kage Heavyweight Hoodie');

  const priceSorted = filterProducts(products, { sortBy: 'price-asc' });
  assert.equal(priceSorted[0].priceUSD, 180);
  assert.equal(priceSorted[1].priceUSD, 420);
});

test('validateOperatorPasscode validates 0804 and rejects incorrect pins', () => {
  assert.equal(validateOperatorPasscode('0804'), true);
  assert.equal(validateOperatorPasscode(' 0804 '), true);
  assert.equal(validateOperatorPasscode('0000'), false);
  assert.equal(validateOperatorPasscode('1234'), false);
});

test('updateOrderStatus updates status of target order only', () => {
  const initialOrders: Order[] = [
    {
      orderId: 'KLM-1001',
      customer: {
        fullName: 'Jane Doe',
        email: 'jane@test.com',
        address: '123 Main St',
        city: 'Tokyo',
        postalCode: '100-0001',
        country: 'Japan',
      },
      items: [],
      subtotalUSD: 480,
      discountUSD: 0,
      shippingUSD: 0,
      totalUSD: 480,
      currency: 'USD',
      date: 'Oct 27, 2026',
      status: 'Confirmed',
      trackingNumber: 'DHL-12345',
    },
  ];

  const updated = updateOrderStatus(initialOrders, 'KLM-1001', 'In Production');
  assert.equal(updated[0].status, 'In Production');
});

test('findOrderByReference matches by order ID, prefixed ID, and tracking number', () => {
  const orders: Order[] = [
    {
      orderId: 'KLM-4091',
      customer: {
        fullName: 'Kenji Takahashi',
        email: 'kenji@omotesando.jp',
        address: 'Minato-ku',
        city: 'Tokyo',
        postalCode: '107-0062',
        country: 'Japan',
      },
      items: [],
      subtotalUSD: 666,
      discountUSD: 0,
      shippingUSD: 0,
      totalUSD: 666,
      currency: 'USD',
      date: 'Oct 26, 2026',
      status: 'In Production',
      trackingNumber: 'DHL-EXP-88910423',
    },
  ];

  // Match exact ID
  assert.equal(findOrderByReference(orders, 'KLM-4091')?.orderId, 'KLM-4091');
  // Match lower case and extra spaces
  assert.equal(findOrderByReference(orders, '  klm-4091 ')?.orderId, 'KLM-4091');
  // Match without prefix
  assert.equal(findOrderByReference(orders, '4091')?.orderId, 'KLM-4091');
  // Match tracking number
  assert.equal(findOrderByReference(orders, 'DHL-EXP-88910423')?.orderId, 'KLM-4091');
  // Non-existent
  assert.equal(findOrderByReference(orders, 'KLM-9999'), undefined);
});

test('getOrderProgressStage returns accurate stages and milestones', () => {
  const confirmed = getOrderProgressStage('Confirmed');
  assert.equal(confirmed.stage, 0);
  assert.equal(confirmed.percent, 25);
  assert.equal(confirmed.isCancelled, false);

  const inProd = getOrderProgressStage('In Production');
  assert.equal(inProd.stage, 1);
  assert.equal(inProd.percent, 55);

  const dispatched = getOrderProgressStage('Dispatched');
  assert.equal(dispatched.stage, 2);
  assert.equal(dispatched.percent, 85);

  const delivered = getOrderProgressStage('Delivered');
  assert.equal(delivered.stage, 3);
  assert.equal(delivered.percent, 100);

  const cancelled = getOrderProgressStage('Cancelled');
  assert.equal(cancelled.stage, -1);
  assert.equal(cancelled.isCancelled, true);
});


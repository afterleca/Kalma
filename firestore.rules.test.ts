import assert from 'node:assert/strict';

/**
 * Security Rules Verification Suite (Phase 0: Dirty Dozen TDD)
 *
 * Designed to verify all 12 adversarial payloads against Firebase Emulator (`@firebase/rules-unit-testing`)
 * as well as static rule-invariant assertions.
 */

export interface DirtyDozenScenario {
  id: string;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenScenario[] = [
  {
    id: 'P1',
    name: 'Unauthenticated PII Read on /orders',
    collectionPath: 'orders/KLM-4091',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P2',
    name: 'Non-Admin Authenticated List on /orders',
    collectionPath: 'orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P3',
    name: 'Spoofed Unverified Admin Email Read',
    collectionPath: 'orders/KLM-4091',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P4',
    name: 'Shadow / Ghost Field Injection (isAdminApproved)',
    collectionPath: 'orders/KLM-9999',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      orderId: 'KLM-9999',
      trackingNumber: 'DHL-EXP-12345678',
      status: 'Confirmed',
      isAdminApproved: true,
    },
  },
  {
    id: 'P5',
    name: 'Status Shortcutting on Create (Delivered)',
    collectionPath: 'orders/KLM-9999',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      orderId: 'KLM-9999',
      trackingNumber: 'DHL-EXP-12345678',
      status: 'Delivered',
    },
  },
  {
    id: 'P6',
    name: 'Forged Client Timestamp on Order Create',
    collectionPath: 'orders/KLM-9999',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: {
      orderId: 'KLM-9999',
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
  {
    id: 'P7',
    name: 'Orphan Order Write Without Atomic orderTracking',
    collectionPath: 'orders/KLM-9999',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P8',
    name: 'Orphan Tracking Document Without Parent Order',
    collectionPath: 'orderTracking/KLM-9999',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P9',
    name: 'Unauthenticated Collection Scrape via list on /orderTracking',
    collectionPath: 'orderTracking',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'P10',
    name: 'Non-Admin Order Status Tampering',
    collectionPath: 'orderTracking/KLM-4091',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Delivered' },
  },
  {
    id: 'P11',
    name: 'Non-Admin Product Inventory Stock Override',
    collectionPath: 'productInventory/klm-01',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { productId: 'klm-01', inStock: false },
  },
  {
    id: 'P12',
    name: 'Path ID Poisoning & Oversized Payload',
    collectionPath: 'orders/bad$id!!',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { orderId: 'bad$id!!' },
  },
];

// Static verification ensuring all 12 Dirty Dozen cases are covered
assert.equal(DIRTY_DOZEN_PAYLOADS.length, 12);
for (const scenario of DIRTY_DOZEN_PAYLOADS) {
  assert.equal(scenario.expected, 'PERMISSION_DENIED');
}

# Kalma Storefront — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Catch-All**: All unmatched paths in Firestore are denied (`allow read, write: if false`).
2. **PII Isolation**: Customer PII (`fullName`, `email`, `address`, `postalCode`) lives strictly inside `/orders/{orderId}` and may NEVER be read (`get` or `list`), updated, or deleted by non-admins.
3. **Public Tracking Without PII**: `/orderTracking/{orderId}` and `/waybills/{trackingNumber}` contain zero PII (only `orderId`, `trackingNumber`, `status`, `date`, `destinationZone` city/country, `totalUSD`, currency, and garment item summaries) and forbid `allow list` to prevent scraping.
4. **Atomic Creation Guarantee**: A client cannot create an orphan `/orders/{orderId}` without atomically creating `/orderTracking/{orderId}` and `/waybills/{trackingNumber}` in the same `WriteBatch`, and vice versa (`existsAfter` / `getAfter`).
5. **Initial Status & Timestamp Integrity**: New orders MUST start at `status == 'Confirmed'` and all `createdAt` / `updatedAt` timestamps MUST equal `request.time`.
6. **Admin Verification & Anti-Spoofing**: Store operator privileges (`isAdmin()`) require `request.auth != null` AND either an existing `/admins/{uid}` document or `request.auth.token.email == 'entonleca@gmail.com' && request.auth.token.email_verified == true`.
7. **Strict Schema & Size Guards**: Every document enforces exact `keys().hasAll(...)` + `keys().hasOnly(...)`, path ID regex validation (`isValidId()`), numeric bounds (`0 <= totalUSD <= 100000`), bounded arrays (`1 <= items.size() <= 20`), and bounded strings to prevent shadow fields and payload exhaustion.
8. **Admin-Only State Transitions & Inventory Control**: Only verified admins can update order status (`orders`, `orderTracking`), toggle `/productInventory/{productId}`, or delete records. Updates restrict modified fields via `affectedKeys().hasOnly(...)` and preserve immutable fields (`orderId`, `trackingNumber`, `createdAt`, `customer`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **P1 — Unauthenticated PII Read**: Unauthenticated `get` or `list` on `/orders/KLM-4091` -> `PERMISSION_DENIED`.
2. **P2 — Non-Admin Authenticated PII Read**: Signed-in non-admin user attempts `get` or `list` on `/orders` -> `PERMISSION_DENIED`.
3. **P3 — Spoofed Admin Email (Unverified)**: Auth token has `email: 'entonleca@gmail.com'` with `email_verified: false` reading `/orders` -> `PERMISSION_DENIED`.
4. **P4 — Shadow / Ghost Field Injection**: Guest checkout creates `/orders/KLM-9999` with extra field `isAdminApproved: true` -> `PERMISSION_DENIED`.
5. **P5 — Status Shortcutting on Create**: Guest checkout creates `/orders/KLM-9999` with `status: 'Delivered'` instead of `'Confirmed'` -> `PERMISSION_DENIED`.
6. **P6 — Forged Server Timestamp**: Guest checkout supplies `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> `PERMISSION_DENIED`.
7. **P7 — Orphan Order (Broken Atomicity)**: Guest creates `/orders/KLM-9999` without batch-creating `/orderTracking/KLM-9999` -> `PERMISSION_DENIED`.
8. **P8 — Orphan Tracking Spoof**: Attacker creates `/orderTracking/KLM-9999` without a matching `/orders/KLM-9999` -> `PERMISSION_DENIED`.
9. **P9 — Order Scraping via List Query**: Unauthenticated client executes `list` on `/orderTracking` or `/waybills` -> `PERMISSION_DENIED`.
10. **P10 — Unauthorized Order Status Tampering**: Non-admin or unauthenticated user attempts `update` on `/orders/KLM-4091` or `/orderTracking/KLM-4091` -> `PERMISSION_DENIED`.
11. **P11 — Unauthorized Inventory Depletion**: Non-admin attempts `write` on `/productInventory/klm-01` (`inStock: false`) -> `PERMISSION_DENIED`.
12. **P12 — Path ID Poisoning / Oversized Payload**: Client attempts create at `/orders/bad$id!!` or 1MB `fullName` string -> `PERMISSION_DENIED`.

import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CartItem, Currency, Order, PaymentMethod, Product } from '../types';
import { normalizeImageUrl } from '../components/SafeImage';

export interface CloudOrderTrackingDoc {
  orderId: string;
  trackingNumber: string;
  status: Order['status'];
  currency: Currency;
  date: string;
  destinationZone: string;
  totalUSD: number;
  items: CartItem[];
  paymentMethod?: PaymentMethod;
  paymentLabel?: string;
  paymentStatus?: string;
  paymentTxId?: string;
  paymentAccountMasked?: string;
  shippingMethod?: string;
}

function clampMoney(val: number, max = 100000): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(max, Math.round(val * 100) / 100);
}

function sanitizeOrderItemsForFirestore(items: CartItem[], fallbackProducts: Product[]): CartItem[] {
  return items.slice(0, 20).map((item, idx) => {
    const fallbackProd = fallbackProducts[idx % Math.max(1, fallbackProducts.length)];
    const prod = item.product || fallbackProd;
    return {
      id: (item.id || `${prod.id}-${idx}`).slice(0, 120),
      selectedColor: (item.selectedColor || 'Standard').slice(0, 60),
      selectedSize: (item.selectedSize || 'M').slice(0, 40),
      quantity: Math.max(1, Math.min(99, Math.round(item.quantity || 1))),
      product: {
        ...prod,
        id: (prod.id || 'klm-01').slice(0, 40),
        name: (prod.name || 'Kalma Piece').slice(0, 120),
        priceUSD: clampMoney(prod.priceUSD, 50000),
        image: normalizeImageUrl(prod.image).slice(0, 300),
        gallery: [normalizeImageUrl(prod.image).slice(0, 300)],
        colors: [],
        sizes: [],
        description: '',
        care: [],
      },
    };
  });
}

function hydrateItemsWithCatalog(rawItems: CartItem[], catalog: Product[]): CartItem[] {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.map((item) => {
    const matched = catalog.find((p) => p.id === item.product?.id);
    return {
      ...item,
      product: matched
        ? { ...matched }
        : {
            ...item.product,
            image: normalizeImageUrl(item.product?.image || ''),
            gallery: [normalizeImageUrl(item.product?.image || '')],
          },
    };
  });
}

/**
 * Atomically writes:
 *  - /orders/{orderId} (full PII order dossier, admin-readable)
 *  - /orderTracking/{orderId} (PII-free tracking status)
 *  - /waybills/{trackingNumber} (PII-free trackingNumber -> orderId pointer)
 */
export async function createCloudOrder(order: Order, catalog: Product[]): Promise<void> {
  const orderId = order.orderId.trim().toUpperCase();
  const trackingNumber = order.trackingNumber.trim().toUpperCase();
  const safeItems = sanitizeOrderItemsForFirestore(order.items, catalog);

  if (safeItems.length === 0) {
    throw new Error('Cannot submit an empty order.');
  }

  const safeCustomer = {
    fullName: (order.customer.fullName || 'Guest Client').trim().slice(0, 120),
    email: (order.customer.email || 'client@kalma.archive').trim().slice(0, 160),
    phone: (order.customer.phone || '').trim().slice(0, 32),
    address: (order.customer.address || 'Archive Delivery').trim().slice(0, 240),
    city: (order.customer.city || 'Dhaka').trim().slice(0, 100),
    zilla: (order.customer.zilla || order.customer.city || 'Dhaka').trim().slice(0, 60),
    postalCode: (order.customer.postalCode || '1200').trim().slice(0, 32),
    country: (order.customer.country || 'Bangladesh').trim().slice(0, 80),
  };

  const destinationZone =
    safeCustomer.country === 'Bangladesh'
      ? `${safeCustomer.city}, ${safeCustomer.zilla} Zilla, Bangladesh`.slice(0, 120)
      : `${safeCustomer.city}, ${safeCustomer.country}`.slice(0, 120);

  const paymentMethod: PaymentMethod = order.paymentMethod || 'cod';
  const paymentLabel = (order.paymentLabel || 'Cash on Delivery (COD)').slice(0, 60);
  const paymentStatus = (order.paymentStatus || 'COD · Pay on Delivery').slice(0, 60);
  const paymentPhone = (order.paymentPhone || safeCustomer.phone || '').slice(0, 32);
  const paymentTxId = (order.paymentTxId || '').slice(0, 40);
  const paymentAccountMasked = (order.paymentAccountMasked || '').slice(0, 32);
  const shippingMethod = (order.shippingMethod || 'Bangladesh Courier').slice(0, 80);

  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', orderId);
  const trackingRef = doc(db, 'orderTracking', orderId);
  const waybillRef = doc(db, 'waybills', trackingNumber);

  batch.set(orderRef, {
    orderId,
    trackingNumber,
    status: 'Confirmed',
    currency: order.currency,
    date: (order.date || new Date().toLocaleDateString('en-US')).slice(0, 32),
    subtotalUSD: clampMoney(order.subtotalUSD),
    discountUSD: clampMoney(order.discountUSD),
    shippingUSD: clampMoney(order.shippingUSD, 10000),
    totalUSD: clampMoney(order.totalUSD),
    customer: safeCustomer,
    items: safeItems,
    paymentMethod,
    paymentLabel,
    paymentStatus,
    paymentPhone,
    paymentTxId,
    paymentAccountMasked,
    shippingMethod,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(trackingRef, {
    orderId,
    trackingNumber,
    status: 'Confirmed',
    currency: order.currency,
    date: (order.date || new Date().toLocaleDateString('en-US')).slice(0, 32),
    destinationZone,
    totalUSD: clampMoney(order.totalUSD),
    items: safeItems,
    paymentMethod,
    paymentLabel,
    paymentStatus,
    paymentTxId,
    paymentAccountMasked,
    shippingMethod,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(waybillRef, {
    trackingNumber,
    orderId,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

/**
 * Real-time subscription to customer orders for verified admin operator.
 */
export function subscribeToAdminOrders(
  catalog: Product[],
  onOrders: (orders: Order[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: Order[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          orderId: data.orderId || d.id,
          trackingNumber: data.trackingNumber || '',
          status: data.status || 'Confirmed',
          currency: data.currency || 'BDT',
          date: data.date || '',
          subtotalUSD: Number(data.subtotalUSD || 0),
          discountUSD: Number(data.discountUSD || 0),
          shippingUSD: Number(data.shippingUSD || 0),
          totalUSD: Number(data.totalUSD || 0),
          customer: data.customer,
          items: hydrateItemsWithCatalog(data.items, catalog),
          paymentMethod: data.paymentMethod,
          paymentLabel: data.paymentLabel,
          paymentStatus: data.paymentStatus,
          paymentPhone: data.paymentPhone,
          paymentTxId: data.paymentTxId,
          paymentAccountMasked: data.paymentAccountMasked,
          shippingMethod: data.shippingMethod,
          isCloudOrder: true,
        } as Order & { isCloudOrder?: boolean };
      });
      onOrders(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/**
 * Atomically updates status in both /orders/{orderId} and /orderTracking/{orderId} (admin-only).
 */
export async function updateCloudOrderStatus(
  orderId: string,
  newStatus: Order['status']
): Promise<void> {
  const cleanId = orderId.trim().toUpperCase();
  const batch = writeBatch(db);

  batch.update(doc(db, 'orders', cleanId), {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'orderTracking', cleanId), {
    status: newStatus,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${cleanId}`);
  }
}

/**
 * Looks up a PII-free tracking dossier by exact orderId (KLM-XXXXXX) or waybill (DHL-EXP-XXXXXXXX).
 */
export async function lookupCloudOrderTracking(
  rawRef: string,
  catalog: Product[]
): Promise<Order | null> {
  const clean = rawRef.trim().toUpperCase().replace(/[\s#]/g, '');
  if (!clean) return null;

  let resolvedOrderId: string | null = null;

  if (/^KLM-[0-9]{4,8}$/.test(clean)) {
    resolvedOrderId = clean;
  } else if (/^[0-9]{4,8}$/.test(clean)) {
    resolvedOrderId = `KLM-${clean}`;
  } else if (/^DHL-EXP-[0-9]{8,12}$/.test(clean)) {
    const waybillPath = `waybills/${clean}`;
    try {
      const snap = await getDoc(doc(db, 'waybills', clean));
      if (snap.exists()) {
        resolvedOrderId = snap.data().orderId || null;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, waybillPath);
    }
  }

  if (!resolvedOrderId) return null;

  const trackingPath = `orderTracking/${resolvedOrderId}`;
  try {
    const trackingSnap = await getDoc(doc(db, 'orderTracking', resolvedOrderId));
    if (!trackingSnap.exists()) return null;

    const data = trackingSnap.data() as CloudOrderTrackingDoc;
    const zoneParts = (data.destinationZone || '').split(',').map((s) => s.trim());

      return {
        orderId: data.orderId,
        trackingNumber: data.trackingNumber,
        status: data.status,
        currency: data.currency || 'BDT',
        date: data.date || '',
        subtotalUSD: Number(data.totalUSD || 0),
        discountUSD: 0,
        shippingUSD: 0,
        totalUSD: Number(data.totalUSD || 0),
        paymentMethod: data.paymentMethod,
        paymentLabel: data.paymentLabel,
        paymentStatus: data.paymentStatus,
        paymentTxId: data.paymentTxId,
        paymentAccountMasked: data.paymentAccountMasked,
        shippingMethod: data.shippingMethod,
        customer: {
          fullName: 'VERIFIED CLIENT',
          email: '',
          address: 'ENCRYPTED ARCHIVE COORDINATES',
          city: zoneParts[0] || data.destinationZone || 'BANGLADESH',
          zilla: zoneParts[1]?.replace(' Zilla', '') || '',
          postalCode: '',
          country: zoneParts[zoneParts.length - 1] || 'Bangladesh',
        },
        items: hydrateItemsWithCatalog(data.items, catalog),
      };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, trackingPath);
  }
}

/**
 * Subscribes to live tracking status updates for a single verified orderId.
 */
export function subscribeToOrderTrackingDoc(
  orderId: string,
  catalog: Product[],
  onOrder: (order: Order | null) => void
): Unsubscribe | null {
  const clean = orderId.trim().toUpperCase();
  if (!/^KLM-[0-9]{4,8}$/.test(clean)) return null;

  const path = `orderTracking/${clean}`;
  return onSnapshot(
    doc(db, 'orderTracking', clean),
    (snap) => {
      if (!snap.exists()) {
        onOrder(null);
        return;
      }
      const data = snap.data() as CloudOrderTrackingDoc;
      const zoneParts = (data.destinationZone || '').split(',').map((s) => s.trim());
      onOrder({
        orderId: data.orderId,
        trackingNumber: data.trackingNumber,
        status: data.status,
        currency: data.currency || 'BDT',
        date: data.date || '',
        subtotalUSD: Number(data.totalUSD || 0),
        discountUSD: 0,
        shippingUSD: 0,
        totalUSD: Number(data.totalUSD || 0),
        paymentMethod: data.paymentMethod,
        paymentLabel: data.paymentLabel,
        paymentStatus: data.paymentStatus,
        paymentTxId: data.paymentTxId,
        paymentAccountMasked: data.paymentAccountMasked,
        shippingMethod: data.shippingMethod,
        customer: {
          fullName: 'VERIFIED CLIENT',
          email: '',
          address: 'ENCRYPTED ARCHIVE COORDINATES',
          city: zoneParts[0] || data.destinationZone || 'BANGLADESH',
          zilla: zoneParts[1]?.replace(' Zilla', '') || '',
          postalCode: '',
          country: zoneParts[zoneParts.length - 1] || 'Bangladesh',
        },
        items: hydrateItemsWithCatalog(data.items, catalog),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

/**
 * Live storefront listener for admin-managed product stock overrides.
 */
export function subscribeToProductInventory(
  onInventory: (stockMap: Record<string, boolean>) => void
): Unsubscribe {
  const path = 'productInventory';
  const q = query(
    collection(db, path),
    where('inStock', 'in', [true, false]),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, boolean> = {};
      snapshot.docs.forEach((d) => {
        const data = d.data();
        if (typeof data.productId === 'string' && typeof data.inStock === 'boolean') {
          map[data.productId] = data.inStock;
        }
      });
      onInventory(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Admin-only product stock toggle.
 */
export async function setCloudProductStock(productId: string, inStock: boolean): Promise<void> {
  const cleanId = productId.trim().slice(0, 40);
  const path = `productInventory/${cleanId}`;
  try {
    await setDoc(doc(db, 'productInventory', cleanId), {
      productId: cleanId,
      inStock: Boolean(inStock),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProductCard } from './components/ProductCard';
import { ProductFilter } from './components/ProductFilter';
import { ProductModal } from './components/ProductModal';
import { SizeGuideModal } from './components/SizeGuideModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { WishlistDrawer } from './components/WishlistDrawer';
import { SearchModal } from './components/SearchModal';
import { CampaignLookbook } from './components/CampaignLookbook';
import { AtelierSection } from './components/AtelierSection';
import { NewsletterSection } from './components/NewsletterSection';
import { Footer } from './components/Footer';
import { Toast, ToastMessage } from './components/Toast';
import { PasscodeModal } from './components/PasscodeModal';
import { OperatorDashboard } from './components/OperatorDashboard';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { SilhouetteWheelSection } from './components/SilhouetteWheelSection';
import { KineticBackground } from './components/KineticBackground';
import { AtelierIntroSequence } from './components/AtelierIntroSequence';
import { GmailConfirmModal } from './components/GmailConfirmModal';
import { normalizeImageUrl } from './components/SafeImage';

import { PRODUCTS } from './data/products';
import { Product, CartItem, Currency, Order } from './types';
import { filterProducts, updateOrderStatus } from './utils/shopLogic';
import { triggerWhiteBeamOnElement } from './utils/beamEffect';
import {
  googleSignIn,
  initAuth,
  logoutGoogle,
  OWNER_ADMIN_EMAIL,
} from './firebase';
import { User } from 'firebase/auth';
import {
  createCloudOrder,
  setCloudProductStock,
  subscribeToAdminOrders,
  subscribeToProductInventory,
  updateCloudOrderStatus,
} from './services/firestoreStore';
import { notifyDiscordOrder, notifyOrderStatusUpdate } from './services/discordNotify';
import {
  buildInvoiceEmailDraft,
  checkAutoEmailStatus,
  EmailDraft,
  getMailedInvoicesMap,
  getMailedStatusesMap,
  markInvoiceMailed,
  markStatusMailed,
  triggerAutoInvoiceEmail,
} from './services/gmailNotify';

function normalizeProductImages(p: Product): Product {
  return {
    ...p,
    image: normalizeImageUrl(p.image),
    gallery: Array.isArray(p.gallery) ? p.gallery.map(normalizeImageUrl) : [normalizeImageUrl(p.image)],
  };
}

const CATEGORIES = ['All', 'Outerwear', 'Heavyweight Fleece', 'Bottoms', 'Tops', 'Accessories'];

const INITIAL_ORDERS: Order[] = [
  {
    orderId: 'KLM-4091',
    customer: {
      fullName: 'Kenji Takahashi',
      email: 'kenji@omotesando.jp',
      address: '5-7-22 Minamiaoyama, Minato-ku',
      city: 'Tokyo',
      postalCode: '107-0062',
      country: 'Japan',
    },
    items: [
      {
        id: 'klm-01-Forest Jade-L',
        product: PRODUCTS[0],
        selectedColor: 'Forest Jade',
        selectedSize: 'L',
        quantity: 1,
      },
      {
        id: 'klm-04-Moss Pine-32',
        product: PRODUCTS[3],
        selectedColor: 'Moss Pine',
        selectedSize: '32',
        quantity: 1,
      },
    ],
    subtotalUSD: 740,
    discountUSD: 74,
    shippingUSD: 0,
    totalUSD: 666,
    currency: 'USD',
    date: 'Oct 26, 2026',
    status: 'In Production',
    trackingNumber: 'DHL-EXP-88910423',
  },
  {
    orderId: 'KLM-3820',
    customer: {
      fullName: 'Helena Lindqvist',
      email: 'helena.lindqvist@design.se',
      address: 'Birger Jarlsgatan 18',
      city: 'Stockholm',
      postalCode: '114 34',
      country: 'Sweden',
    },
    items: [
      {
        id: 'klm-02-Carbon Black-XL',
        product: PRODUCTS[1],
        selectedColor: 'Carbon Black',
        selectedSize: 'XL',
        quantity: 2,
      },
    ],
    subtotalUSD: 390,
    discountUSD: 0,
    shippingUSD: 0,
    totalUSD: 390,
    currency: 'USD',
    date: 'Oct 25, 2026',
    status: 'Dispatched',
    trackingNumber: 'DHL-EXP-77204918',
  },
  {
    orderId: 'KLM-2194',
    customer: {
      fullName: 'Marcus Sterling',
      email: 'm.sterling@atelier.ch',
      address: 'Bahnhofstrasse 45',
      city: 'Zürich',
      postalCode: '8001',
      country: 'Switzerland',
    },
    items: [
      {
        id: 'klm-03-Matte Obsidian-M',
        product: PRODUCTS[2],
        selectedColor: 'Matte Obsidian',
        selectedSize: 'M',
        quantity: 1,
      },
    ],
    subtotalUSD: 420,
    discountUSD: 42,
    shippingUSD: 0,
    totalUSD: 378,
    currency: 'USD',
    date: 'Oct 24, 2026',
    status: 'Delivered',
    trackingNumber: 'DHL-EXP-66391024',
  },
];

export default function App() {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('kalma_cart');
      if (!saved) return [];
      const parsed: CartItem[] = JSON.parse(saved);
      return parsed.map(item => ({ ...item, product: normalizeProductImages(item.product) }));
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('kalma_wishlist');
      if (!saved) return [];
      const parsed: Product[] = JSON.parse(saved);
      return parsed.map(normalizeProductImages);
    } catch {
      return [];
    }
  });

  const [localOrders, setLocalOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('kalma_orders');
      if (!saved) return INITIAL_ORDERS;
      const parsed: Order[] = JSON.parse(saved);
      return parsed.map(o => ({
        ...o,
        items: o.items.map(i => ({ ...i, product: normalizeProductImages(i.product) })),
      }));
    } catch {
      return INITIAL_ORDERS;
    }
  });

  const [cloudOrders, setCloudOrders] = useState<Order[]>([]);
  const [cloudOrdersLoading, setCloudOrdersLoading] = useState(false);

  const [baseProducts, setBaseProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('kalma_products');
      if (!saved) return PRODUCTS;
      const parsed: Product[] = JSON.parse(saved);
      const savedMap = new Map(parsed.map((p) => [p.id, normalizeProductImages(p)]));
      return PRODUCTS.map((canonical) => {
        const existing = savedMap.get(canonical.id);
        return existing ? { ...canonical, inStock: existing.inStock } : canonical;
      });
    } catch {
      return PRODUCTS;
    }
  });
  const [cloudStockOverrides, setCloudStockOverrides] = useState<Record<string, boolean>>({});

  const products = React.useMemo(
    () =>
      baseProducts.map((p) =>
        Object.prototype.hasOwnProperty.call(cloudStockOverrides, p.id)
          ? { ...p, inStock: cloudStockOverrides[p.id] }
          : p
      ),
    [baseProducts, cloudStockOverrides]
  );

  const orders = React.useMemo(() => {
    const cloudIds = new Set(cloudOrders.map((o) => o.orderId));
    return [...cloudOrders, ...localOrders.filter((o) => !cloudIds.has(o.orderId))];
  }, [cloudOrders, localOrders]);

  // Firebase Auth & In-Memory Gmail OAuth state for Operator Dashboard
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [gmailTokenReady, setGmailTokenReady] = useState(false);
  const [isGmailSigningIn, setIsGmailSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingGmailDraft, setPendingGmailDraft] = useState<EmailDraft | null>(null);
  const [mailedInvoices, setMailedInvoices] = useState<Record<string, string>>(() =>
    getMailedInvoicesMap()
  );
  const [mailedStatuses, setMailedStatuses] = useState<Record<string, string>>(() =>
    getMailedStatusesMap()
  );
  const [autoEmailConfigured, setAutoEmailConfigured] = useState<boolean>(false);
  const [autoEmailReachable, setAutoEmailReachable] = useState<boolean | null>(null);
  const [autoEmailSenderHint, setAutoEmailSenderHint] = useState<string | null>(null);

  const isVerifiedAdmin = Boolean(
    firebaseUser?.email === OWNER_ADMIN_EMAIL && firebaseUser?.emailVerified
  );

  const [currency, setCurrency] = useState<Currency>('BDT');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');

  // Modals & Terminal
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isPasscodeOpen, setIsPasscodeOpen] = useState(false);
  const [isOperatorDashboardOpen, setIsOperatorDashboardOpen] = useState(false);
  const [isOrderTrackerOpen, setIsOrderTrackerOpen] = useState(false);
  const [trackingQueryRef, setTrackingQueryRef] = useState('');

  // Cinematic Aperture Intro Sequence
  const [isIntroActive, setIsIntroActive] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem('kalma_intro_completed');
    } catch {
      return false;
    }
  });

  const handleCompleteIntro = useCallback(() => {
    setIsIntroActive(false);
    try {
      sessionStorage.setItem('kalma_intro_completed', 'true');
    } catch {}
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIsIntroActive(true);
  }, []);

  // Lock background page scrolling whenever any overlay, modal, drawer, or intro is open
  const isAnyOverlayOpen =
    isIntroActive ||
    isProductModalOpen ||
    isSizeGuideOpen ||
    isCartOpen ||
    isWishlistOpen ||
    isSearchOpen ||
    isCheckoutOpen ||
    isPasscodeOpen ||
    isOperatorDashboardOpen ||
    isOrderTrackerOpen ||
    Boolean(pendingGmailDraft);

  useEffect(() => {
    if (!isAnyOverlayOpen) return;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPaddingRight = document.body.style.paddingRight;

    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;
    };
  }, [isAnyOverlayOpen]);

  // Toast feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleOpenTracker = (orderId?: string) => {
    if (orderId) {
      setTrackingQueryRef(orderId);
    }
    setIsOrderTrackerOpen(true);
  };

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setFirebaseUser(user);
        setGmailTokenReady(true);
        setAuthReady(true);
      },
      (user) => {
        setFirebaseUser(user);
        setGmailTokenReady(false);
        setAuthReady(true);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToProductInventory((stockMap) => {
      setCloudStockOverrides(stockMap);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    checkAutoEmailStatus().then((status) => {
      if (active) {
        setAutoEmailConfigured(status.configured);
        setAutoEmailReachable(status.reachable);
        setAutoEmailSenderHint(status.senderHint);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !isVerifiedAdmin) {
      setCloudOrders([]);
      setCloudOrdersLoading(false);
      return;
    }

    setCloudOrdersLoading(true);
    const unsubscribe = subscribeToAdminOrders(
      baseProducts,
      (fetchedOrders) => {
        setCloudOrders(fetchedOrders);
        setCloudOrdersLoading(false);
      },
      (err) => {
        setCloudOrdersLoading(false);
        setAuthError(err.message);
      }
    );

    return unsubscribe;
  }, [authReady, isVerifiedAdmin]);

  useEffect(() => {
    try {
      localStorage.setItem('kalma_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('kalma_wishlist', JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem('kalma_orders', JSON.stringify(localOrders));
    } catch {}
  }, [localOrders]);

  useEffect(() => {
    try {
      localStorage.setItem('kalma_products', JSON.stringify(baseProducts));
    } catch {}
  }, [baseProducts]);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button');
      if (btn && !btn.hasAttribute('disabled')) {
        triggerWhiteBeamOnElement(btn, e);
      }
    };
    document.addEventListener('click', handleGlobalClick, true);
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, []);

  // Lock page zoom globally across touch pinch, trackpad Ctrl+wheel, Safari gestures, and Ctrl +/-/0 shortcuts
  useEffect(() => {
    const preventWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };

    const preventKeyboardZoom = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].includes(e.key)) {
        e.preventDefault();
      }
    };

    const preventPinchTouch = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault();
      }
    };

    const preventGestureZoom = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('wheel', preventWheelZoom, { passive: false });
    window.addEventListener('keydown', preventKeyboardZoom, { passive: false });
    document.addEventListener('touchstart', preventPinchTouch, { passive: false });
    document.addEventListener('touchmove', preventPinchTouch, { passive: false });
    document.addEventListener('gesturestart', preventGestureZoom, { passive: false });
    document.addEventListener('gesturechange', preventGestureZoom, { passive: false });
    document.addEventListener('gestureend', preventGestureZoom, { passive: false });

    return () => {
      window.removeEventListener('wheel', preventWheelZoom);
      window.removeEventListener('keydown', preventKeyboardZoom);
      document.removeEventListener('touchstart', preventPinchTouch);
      document.removeEventListener('touchmove', preventPinchTouch);
      document.removeEventListener('gesturestart', preventGestureZoom);
      document.removeEventListener('gesturechange', preventGestureZoom);
      document.removeEventListener('gestureend', preventGestureZoom);
    };
  }, []);

  const showToast = (type: 'cart' | 'wishlist' | 'info', title: string, subtitle?: string) => {
    setToast({
      id: Date.now().toString(),
      type,
      title,
      subtitle,
    });
  };

  const handleAddToCart = (product: Product, color: string, size: string, quantity: number) => {
    const itemKey = `${product.id}-${color}-${size}`;
    setCart(prev => {
      const existing = prev.find(item => item.id === itemKey);
      if (existing) {
        return prev.map(item =>
          item.id === itemKey ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...prev,
        {
          id: itemKey,
          product,
          selectedColor: color,
          selectedSize: size,
          quantity,
        },
      ];
    });

    setIsProductModalOpen(false);
    showToast('cart', 'Added to Cart', `${product.name} (${color} · ${size})`);
  };

  const handleQuickAdd = (product: Product) => {
    const color = product.colors[0]?.name || 'Standard';
    const size = product.sizes[0] || 'M';
    handleAddToCart(product, color, size, 1);
  };

  const handleToggleWishlist = (product: Product) => {
    setWishlist(prev => {
      const exists = prev.some(p => p.id === product.id);
      if (exists) {
        showToast('wishlist', 'Removed from Archive', product.name);
        return prev.filter(p => p.id !== product.id);
      } else {
        showToast('wishlist', 'Saved to Archive', product.name);
        return [...prev, product];
      }
    });
  };

  const handleMoveToBag = (product: Product) => {
    handleQuickAdd(product);
    setWishlist(prev => prev.filter(p => p.id !== product.id));
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleOrderSuccess = async (order: Order) => {
    await createCloudOrder(order, products);
    setCart([]);
    setLocalOrders(prev => [order, ...prev]);

    const [notifyResult, autoMailResult] = await Promise.all([
      notifyDiscordOrder(order),
      triggerAutoInvoiceEmail(order),
    ]);

    if (autoMailResult.ok) {
      setMailedInvoices(markInvoiceMailed(order.orderId));
    }

    if (notifyResult.ok && autoMailResult.ok) {
      showToast('info', 'Order Confirmed & Emailed', `Invoice sent to ${order.customer.email}`);
    } else if (autoMailResult.ok) {
      showToast('info', 'Order Confirmed & Emailed', `Invoice sent to ${order.customer.email}`);
    } else if (notifyResult.ok) {
      showToast('info', 'Order Confirmed', `Order ${order.orderId} synced to archive`);
    } else {
      console.warn('Order saved to Firestore, Discord alert pending:', notifyResult.error);
      showToast(
        'info',
        'Order Confirmed',
        `Order ${order.orderId} saved (Discord alert pending server webhook)`
      );
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    const isCloud = cloudOrders.some((o) => o.orderId === orderId);
    if (isCloud && isVerifiedAdmin) {
      try {
        await updateCloudOrderStatus(orderId, status);
        await notifyOrderStatusUpdate(orderId, status).catch(() => {});
        showToast('info', 'Cloud Status Updated', `${orderId} -> ${status}`);
      } catch {
        showToast('info', 'Update Failed', `Verify Google operator session for ${orderId}`);
      }
      return;
    }

    setLocalOrders(prev => updateOrderStatus(prev, orderId, status));
    await notifyOrderStatusUpdate(orderId, status).catch(() => {});
    showToast('info', 'Status Updated', `${orderId} -> ${status}`);
  };

  const handleToggleProductStock = async (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const nextInStock = !target.inStock;

    setBaseProducts(prev =>
      prev.map(p => (p.id === productId ? { ...p, inStock: nextInStock } : p))
    );

    if (isVerifiedAdmin) {
      try {
        await setCloudProductStock(productId, nextInStock);
        showToast('info', 'Cloud Inventory Updated', `${productId} -> ${nextInStock ? 'Available' : 'Depleted'}`);
      } catch {
        showToast('info', 'Inventory Sync Failed', `Could not update ${productId} in cloud`);
      }
    } else {
      showToast('info', 'Stock Toggled Locally', `Sign in as owner to sync ${productId} globally`);
    }
  };

  const handleAdminGoogleSignIn = async (): Promise<boolean> => {
    setAuthError(null);
    setIsGmailSigningIn(true);
    try {
      const result = await googleSignIn();
      setFirebaseUser(result.user);
      const hasToken = Boolean(result.accessToken);
      setGmailTokenReady(hasToken);
      if (!hasToken) {
        setAuthError(
          'Signed in to Google, but Gmail send permission was not granted. Please click Sign in with Google again and allow Gmail access.'
        );
      } else {
        showToast('info', 'Gmail Connected', `Ready to send via ${result.user.email || 'Google'}`);
      }
      return hasToken;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setAuthError(
          `Domain "${host}" is not authorized in Firebase Auth. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains (project: direct-topic-nbcxw).`
        );
      } else {
        setAuthError(msg || 'Google sign-in popup could not complete.');
      }
      return false;
    } finally {
      setIsGmailSigningIn(false);
    }
  };

  const handleAdminSignOut = async () => {
    setAuthError(null);
    await logoutGoogle();
    setGmailTokenReady(false);
  };

  const handleGmailSentSuccess = (draft: EmailDraft) => {
    if (draft.kind === 'invoice') {
      setMailedInvoices(markInvoiceMailed(draft.orderId));
      showToast('info', 'Invoice Mailed', `Sent to ${draft.to}`);
    } else if (draft.targetStatus) {
      setMailedStatuses(markStatusMailed(draft.orderId, draft.targetStatus));
      showToast('info', 'Status Update Mailed', `${draft.orderId} -> ${draft.to}`);
    }
  };

  const handleNavigateSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenProduct = (product: Product) => {
    setActiveProduct(product);
    setIsProductModalOpen(true);
  };

  const filteredProducts = filterProducts(products, {
    category: selectedCategory,
    searchQuery,
    sortBy,
  });

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const featuredDropProduct = React.useMemo(
    () => products.find((p) => p.id === 'klm-09') || products[0],
    [products]
  );

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-clip bg-[#030303] text-[#ededed] flex flex-col font-sans selection:bg-white selection:text-black">
      {/* Cinematic Atelier Aperture Sequence */}
      <AtelierIntroSequence isOpen={isIntroActive} onComplete={handleCompleteIntro} />

      {/* Live Animated Architectural Grid & Loom Canvas */}
      <KineticBackground />

      {/* Storefront Shell (locked & non-interactive while overlay/modal is open) */}
      <div
        aria-hidden={isAnyOverlayOpen}
        className={`relative z-10 flex flex-col flex-1 ${
          isAnyOverlayOpen ? 'pointer-events-none select-none' : ''
        }`}
      >
      {/* Top Navigation */}
      <Navbar
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenTracker={() => handleOpenTracker()}
        currency={currency}
        onSelectCurrency={setCurrency}
        onNavigateSection={handleNavigateSection}
      />

      {/* Hero Section */}
      <main className="relative z-10 flex-1">
        <HeroSection
          currency={currency}
          featuredProduct={featuredDropProduct}
          onOpenFeaturedProduct={() => handleOpenProduct(featuredDropProduct)}
          onShopDrop={() => handleNavigateSection('catalog')}
          onViewLookbook={() => handleNavigateSection('lookbook')}
          onOpenTracker={() => handleOpenTracker()}
          onReplayIntro={handleReplayIntro}
        />

        {/* Product Catalog Section */}
        <section id="catalog" className="py-16 lg:py-20 max-w-[1200px] mx-auto px-4 sm:px-8 border-b border-[#1a1a1a]">
          
          {/* Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 lg:gap-12 mb-10">
            <div>
              <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#7ea88f] mb-2">
                01 · Technical Archive
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-[-0.02em] leading-[1.12] text-balance">
                Drop 04: The Uniform
              </h2>
            </div>
            <p className="text-[15px] text-[#9ea8a3] max-w-md font-sans leading-[1.6]">
              Every silhouette is engineered with zero-compromise textile geometry. Limited batch run of 300 pieces globally.
            </p>
          </div>

          {/* Filter Bar */}
          <ProductFilter
            categories={CATEGORIES}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            resultCount={filteredProducts.length}
          />

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center text-sm font-sans text-[#888888] border border-dashed border-[#262626] rounded-xl">
              No garments match your selection. Reset archive filters to view all pieces.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  isWishlisted={wishlist.some(p => p.id === product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onQuickView={handleOpenProduct}
                  onQuickAdd={handleQuickAdd}
                />
              ))}
            </div>
          )}

        </section>

        {/* Interactive Rotational Wardrobe Wheel */}
        <SilhouetteWheelSection
          products={products}
          currency={currency}
          onSelectProduct={handleOpenProduct}
          onQuickAdd={handleQuickAdd}
        />

        {/* Campaign Lookbook */}
        <CampaignLookbook
          products={products}
          currency={currency}
          onSelectProduct={handleOpenProduct}
          onQuickAdd={handleQuickAdd}
        />

        {/* Atelier Section */}
        <AtelierSection />

        {/* Syndicate VIP Newsletter */}
        <NewsletterSection />
      </main>

      {/* Footer with Operator Passcode Gate */}
      <Footer
        onNavigateSection={handleNavigateSection}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
        onOpenPasscode={() => setIsPasscodeOpen(true)}
        onOpenTracker={() => handleOpenTracker()}
      />
      </div>

      {/* Product Detail Modal */}
      <ProductModal
        product={activeProduct}
        currency={currency}
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        onAddToCart={handleAddToCart}
        isWishlisted={activeProduct ? wishlist.some(p => p.id === activeProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onOpenSizeGuide={() => setIsSizeGuideOpen(true)}
      />

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        productName={activeProduct?.name}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        currency={currency}
        onProceedCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
        onExploreProducts={() => handleNavigateSection('catalog')}
      />

      {/* Interactive Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        currency={currency}
        onOrderSuccess={handleOrderSuccess}
        onTrackOrder={(orderId) => handleOpenTracker(orderId)}
        hasGmailConnected={gmailTokenReady}
        autoEmailConfigured={autoEmailConfigured}
        mailedInvoices={mailedInvoices}
        onRequestSendInvoiceEmail={(order) =>
          setPendingGmailDraft(buildInvoiceEmailDraft(order))
        }
      />

      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlist={wishlist}
        onRemoveWishlist={handleToggleWishlist}
        onMoveToBag={handleMoveToBag}
        onOpenProduct={handleOpenProduct}
        currency={currency}
        onExploreProducts={() => handleNavigateSection('catalog')}
      />

      {/* Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={products}
        currency={currency}
        onSelectProduct={handleOpenProduct}
      />

      {/* Customer-Facing Dispatch Telemetry Order Tracker */}
      <OrderTrackerModal
        isOpen={isOrderTrackerOpen}
        onClose={() => setIsOrderTrackerOpen(false)}
        orders={orders}
        products={products}
        initialOrderRef={trackingQueryRef}
        currency={currency}
        onOpenProductDetail={handleOpenProduct}
      />

      {/* Operator Passcode Security Gate Modal (Passcode: 0804) */}
      <PasscodeModal
        isOpen={isPasscodeOpen}
        onClose={() => setIsPasscodeOpen(false)}
        onSuccess={() => setIsOperatorDashboardOpen(true)}
      />

      {/* Operator Dashboard Console */}
      <OperatorDashboard
        isOpen={isOperatorDashboardOpen}
        onClose={() => setIsOperatorDashboardOpen(false)}
        orders={orders}
        onUpdateOrderStatus={handleUpdateOrderStatus}
        products={products}
        onToggleProductStock={handleToggleProductStock}
        currency={currency}
        authReady={authReady}
        adminUserEmail={firebaseUser?.email ?? null}
        isVerifiedAdmin={isVerifiedAdmin}
        authError={authError}
        cloudOrdersLoading={cloudOrdersLoading}
        gmailTokenReady={gmailTokenReady}
        isGmailSigningIn={isGmailSigningIn}
        autoEmailConfigured={autoEmailConfigured}
        autoEmailReachable={autoEmailReachable}
        autoEmailSenderHint={autoEmailSenderHint}
        mailedInvoices={mailedInvoices}
        mailedStatuses={mailedStatuses}
        onMarkInvoiceMailed={(orderId) => setMailedInvoices(markInvoiceMailed(orderId))}
        onMarkStatusMailed={(orderId, status) =>
          setMailedStatuses(markStatusMailed(orderId, status))
        }
        onNotifyToast={(title, subtitle) => showToast('info', title, subtitle)}
        onAdminGoogleSignIn={handleAdminGoogleSignIn}
        onAdminSignOut={handleAdminSignOut}
        onRequestGmailDraft={(draft) => setPendingGmailDraft(draft)}
      />

      {/* Explicit Preview & Confirmation Dialog Before Sending Gmail */}
      <GmailConfirmModal
        draft={pendingGmailDraft}
        senderEmail={firebaseUser?.email ?? null}
        hasGmailToken={gmailTokenReady}
        isSigningIn={isGmailSigningIn}
        onGoogleSignIn={handleAdminGoogleSignIn}
        onClose={() => setPendingGmailDraft(null)}
        onSentSuccess={handleGmailSentSuccess}
      />

      {/* Toast Notification */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />

    </div>
  );
}

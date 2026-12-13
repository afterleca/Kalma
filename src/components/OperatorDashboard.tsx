import React, { useState, useEffect } from 'react';
import { X, Check, Copy, Tag, RefreshCw, ArrowUpRight, Lock, LogOut, Bell, Send, Mail } from 'lucide-react';
import { Order, Product, Currency } from '../types';
import { formatCurrency, calculateDashboardStats } from '../utils/shopLogic';
import { playTactileClick, playAddedToCartTone } from '../utils/audio';
import { SafeImage } from './SafeImage';
import { OWNER_ADMIN_EMAIL } from '../firebase';
import { GoogleSignInButton } from './GoogleSignInButton';
import {
  buildInvoiceEmailDraft,
  buildStatusUpdateEmailDraft,
  EmailDraft,
  sendAutoEmailTest,
  triggerAutoInvoiceEmail,
  triggerAutoStatusEmail,
} from '../services/gmailNotify';
import {
  checkDiscordStatus,
  resendDiscordOrderAlert,
  sendDiscordTestAlert,
} from '../services/discordNotify';

interface OperatorDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: Order['status']) => void;
  products: Product[];
  onToggleProductStock: (productId: string) => void;
  currency: Currency;
  authReady: boolean;
  adminUserEmail: string | null;
  isVerifiedAdmin: boolean;
  authError: string | null;
  cloudOrdersLoading: boolean;
  gmailTokenReady: boolean;
  isGmailSigningIn: boolean;
  autoEmailConfigured: boolean;
  autoEmailReachable: boolean | null;
  autoEmailSenderHint: string | null;
  mailedInvoices: Record<string, string>;
  mailedStatuses: Record<string, string>;
  onMarkInvoiceMailed: (orderId: string) => void;
  onMarkStatusMailed: (orderId: string, status: Order['status']) => void;
  onNotifyToast: (title: string, subtitle?: string) => void;
  onAdminGoogleSignIn: () => void;
  onAdminSignOut: () => void;
  onRequestGmailDraft: (draft: EmailDraft) => void;
}

export const OperatorDashboard: React.FC<OperatorDashboardProps> = ({
  isOpen,
  onClose,
  orders,
  onUpdateOrderStatus,
  products,
  onToggleProductStock,
  currency,
  authReady,
  adminUserEmail,
  isVerifiedAdmin,
  authError,
  cloudOrdersLoading,
  gmailTokenReady,
  isGmailSigningIn,
  autoEmailConfigured,
  autoEmailReachable,
  autoEmailSenderHint,
  mailedInvoices,
  mailedStatuses,
  onMarkInvoiceMailed,
  onMarkStatusMailed,
  onNotifyToast,
  onAdminGoogleSignIn,
  onAdminSignOut,
  onRequestGmailDraft,
}) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory' | 'vouchers' | 'alerts'>('orders');
  const [orderFilter, setOrderFilter] = useState<string>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [copiedTracking, setCopiedTracking] = useState<string | null>(null);
  const [promptEmailOnStatusChange, setPromptEmailOnStatusChange] = useState(true);

  // Discord Webhook Notification Status & Test State
  const [discordConfigured, setDiscordConfigured] = useState<boolean | null>(null);
  const [discordReachable, setDiscordReachable] = useState<boolean | null>(null);
  const [discordTesting, setDiscordTesting] = useState(false);
  const [discordFeedback, setDiscordFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [resendingOrderAlert, setResendingOrderAlert] = useState(false);
  const [orderAlertFeedback, setOrderAlertFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Automatic Email SMTP Test & Action State
  const [emailTesting, setEmailTesting] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [sendingOrderEmailId, setSendingOrderEmailId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    checkDiscordStatus().then((res) => {
      if (active) {
        setDiscordConfigured(res.configured);
        setDiscordReachable(res.reachable);
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, activeTab]);

  const handleTestDiscordAlert = async () => {
    if (discordTesting) return;
    playTactileClick();
    setDiscordTesting(true);
    setDiscordFeedback(null);
    const res = await sendDiscordTestAlert();
    setDiscordTesting(false);
    if (res.ok) {
      playAddedToCartTone();
      setDiscordConfigured(true);
      setDiscordReachable(true);
      setDiscordFeedback({
        ok: true,
        text: 'Test message delivered! Check your Discord channel.',
      });
    } else {
      setDiscordFeedback({
        ok: false,
        text: res.error || 'Failed to deliver test alert.',
      });
    }
  };

  const handleResendOrderDiscord = async (orderId: string) => {
    if (resendingOrderAlert) return;
    playTactileClick();
    setResendingOrderAlert(true);
    setOrderAlertFeedback(null);
    const res = await resendDiscordOrderAlert(orderId);
    setResendingOrderAlert(false);
    if (res.ok) {
      playAddedToCartTone();
      setOrderAlertFeedback({
        ok: true,
        text: `Order ${orderId} alert delivered to Discord.`,
      });
    } else {
      setOrderAlertFeedback({
        ok: false,
        text: res.error || 'Could not deliver order alert to Discord.',
      });
    }
  };

  const handleTestAutoEmail = async () => {
    if (emailTesting) return;
    playTactileClick();
    setEmailTesting(true);
    setEmailFeedback(null);
    const res = await sendAutoEmailTest();
    setEmailTesting(false);
    if (res.ok) {
      playAddedToCartTone();
      setEmailFeedback({
        ok: true,
        text: `Test Kalma invoice delivered automatically to ${res.to || adminUserEmail}!`,
      });
    } else {
      setEmailFeedback({
        ok: false,
        text: res.error || 'Could not send test email.',
      });
    }
  };

  const handleSendInvoice = async (order: Order) => {
    if (autoEmailConfigured && isVerifiedAdmin) {
      setSendingOrderEmailId(order.orderId);
      const res = await triggerAutoInvoiceEmail(order);
      setSendingOrderEmailId(null);
      if (res.ok) {
        playAddedToCartTone();
        onMarkInvoiceMailed(order.orderId);
        onNotifyToast('Invoice Sent Automatically', `Mailed to ${res.to || order.customer.email}`);
        return;
      }
      if (!res.skipped && res.error) {
        onNotifyToast('Auto-Email Failed', res.error);
      }
    }
    onRequestGmailDraft(buildInvoiceEmailDraft(order));
  };

  const handleStatusChangeAndNotify = async (order: Order, nextStatus: Order['status']) => {
    onUpdateOrderStatus(order.orderId, nextStatus);
    if (!promptEmailOnStatusChange || nextStatus === order.status || !order.customer.email) {
      return;
    }

    if (autoEmailConfigured && isVerifiedAdmin) {
      const res = await triggerAutoStatusEmail(order, nextStatus);
      if (res.ok) {
        onMarkStatusMailed(order.orderId, nextStatus);
        onNotifyToast(
          'Status Auto-Emailed',
          `${order.orderId} (${nextStatus}) → ${res.to || order.customer.email}`
        );
        return;
      }
    }

    onRequestGmailDraft(buildStatusUpdateEmailDraft(order, nextStatus));
  };

  // Custom Promo Codes state in dashboard
  const [customCodes, setCustomCodes] = useState<Array<{ code: string; percent: number; uses: number }>>([
    { code: 'KALMA10', percent: 10, uses: 142 },
    { code: 'OBSIDIAN15', percent: 15, uses: 89 },
    { code: 'VIP20', percent: 20, uses: 34 },
    { code: 'DROP04', percent: 10, uses: 61 },
  ]);
  const [newCodeName, setNewCodeName] = useState('');
  const [newCodePercent, setNewCodePercent] = useState('15');

  if (!isOpen) return null;

  const stats = calculateDashboardStats(orders, products);

  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'All') return true;
    return o.status === orderFilter;
  });

  const handleCopyTracking = (tracking: string) => {
    playTactileClick();
    navigator.clipboard.writeText(tracking);
    setCopiedTracking(tracking);
    setTimeout(() => setCopiedTracking(null), 2000);
  };

  const handleCreateCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCodeName.trim()) return;
    playAddedToCartTone();
    const percent = Math.min(100, Math.max(1, parseInt(newCodePercent, 10) || 10));
    setCustomCodes((prev) => [
      { code: newCodeName.trim().toUpperCase(), percent, uses: 0 },
      ...prev,
    ]);
    setNewCodeName('');
  };

  const statusColors: Record<Order['status'], string> = {
    Confirmed: 'border-white text-white bg-black',
    'In Production': 'border-[#c9a227] text-[#c9a227] bg-[#1a1608]',
    Dispatched: 'border-[#40916c] text-[#74c69d] bg-[#0c1a13]',
    Delivered: 'border-white/50 text-white/70 bg-[#111111]',
    Cancelled: 'border-[#ff4444] text-[#ff6666] bg-[#1f0a0a]',
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/62 backdrop-blur-2xl text-[#f2f2f2] font-mono overflow-y-auto overscroll-contain animate-fade-in flex flex-col">
      {/* Top Operator Command Bar */}
      <header className="sticky top-0 z-20 glossy-obsidian-header px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/assets/aistudio/1797133209992_7581f070.png"
            alt="Kalma KA mark"
            referrerPolicy="no-referrer"
            className="w-7 h-7 object-contain shrink-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
          />
          <span className="font-display text-sm sm:text-base font-normal tracking-[0.2em] text-white uppercase">
            KALMA // OPERATOR TERMINAL
          </span>
          <span className="hidden sm:inline-block text-[10px] text-[#7a8981] border-l border-white/12 pl-3 uppercase">
            PASSCODE: 0804 [ VERIFIED ]
          </span>
          {isVerifiedAdmin && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[10px] text-[#74c69d] border border-[#40916c]/40 bg-[#0c1a13]/75 rounded-lg px-2.5 py-0.5 uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-[#40916c] animate-pulse" />
              <span>CLOUD LIVE · {adminUserEmail}</span>
            </span>
          )}
        </div>

        <div className="relative z-10 flex items-center gap-2">
          {adminUserEmail && (
            <button
              onClick={() => {
                playTactileClick();
                onAdminSignOut();
              }}
              className="btn-frosted rounded-xl px-3 py-1.5 text-[#b5c4bc] hover:text-white text-[11px] uppercase font-bold tracking-wider cursor-pointer flex items-center gap-1.5"
              title="Sign out of operator Google session"
            >
              <LogOut className="w-3 h-3" />
              <span className="hidden sm:inline">SIGN OUT</span>
            </button>
          )}

          <button
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="btn-frosted-light rounded-xl px-3 sm:px-4 py-1.5 text-xs uppercase font-bold tracking-wider cursor-pointer"
          >
            <span>EXIT TERMINAL</span>
          </button>
        </div>
      </header>

      {/* Main Terminal Body */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-8 flex-1 space-y-8">

        {/* Cloud Verification Gate Banner */}
        {authReady && !isVerifiedAdmin && (
          <div className="p-5 sm:p-6 glossy-obsidian-card rounded-2xl !border-[#40916c]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#74c69d] uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {adminUserEmail
                    ? 'UNAUTHORIZED GOOGLE SESSION FOR LIVE CLOUD SYNC'
                    : 'VERIFY GOOGLE ACCOUNT TO SYNC EXTERNAL ORDERS'}
                </span>
              </div>
              <p className="text-xs text-[#aaaaaa] max-w-2xl leading-relaxed">
                {adminUserEmail
                  ? `Signed in as ${adminUserEmail}. Switch to verified store owner account (${OWNER_ADMIN_EMAIL}) to view real-time customer orders placed across Chrome and external browsers.`
                  : `Orders placed on the published site from any customer browser are saved to the shared cloud database. Sign in with your verified owner account (${OWNER_ADMIN_EMAIL}) to stream and manage all live orders here.`}
              </p>
              {authError && (
                <p className="text-[11px] text-[#ff7777] uppercase">{authError}</p>
              )}
            </div>

            <GoogleSignInButton
              onClick={() => {
                playTactileClick();
                onAdminGoogleSignIn();
              }}
              disabled={isGmailSigningIn}
              label={
                isGmailSigningIn
                  ? 'Connecting...'
                  : adminUserEmail
                  ? 'Switch Google Account'
                  : 'Sign in with Google'
              }
            />
          </div>
        )}

        {cloudOrdersLoading && isVerifiedAdmin && (
          <div className="px-4 py-2 rounded-xl bg-[#0c1a13]/75 border border-[#40916c]/40 text-[11px] text-[#74c69d] uppercase flex items-center gap-2">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>SYNCHRONIZING LIVE CUSTOMER ORDERS FROM FIRESTORE...</span>
          </div>
        )}

        {/* KPI Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 glossy-obsidian-card rounded-2xl">
            <span className="text-[10px] text-[#8da397] uppercase block mb-1">
              GROSS DISPATCH VALUE
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {formatCurrency(stats.totalRevenueUSD, currency)}
            </span>
            <span className="text-[10px] text-[#6d7c74] block mt-1 uppercase tabular-nums">
              AVG: {formatCurrency(stats.averageOrderValueUSD, currency)} / ORDER
            </span>
          </div>

          <div className="p-5 glossy-obsidian-card rounded-2xl">
            <span className="text-[10px] text-[#8da397] uppercase block mb-1">
              ACTIVE ALLOCATIONS
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {stats.activeOrdersCount}
            </span>
            <span className="text-[10px] text-[#6d7c74] block mt-1 uppercase tabular-nums">
              TOTAL RECORDED: {stats.orderCount}
            </span>
          </div>

          <div className="p-5 glossy-obsidian-card rounded-2xl">
            <span className="text-[10px] text-[#8da397] uppercase block mb-1">
              INVENTORY RATIO
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              {stats.inStockProducts} / {stats.totalProducts}
            </span>
            <span className="text-[10px] text-[#6d7c74] block mt-1 uppercase">
              CATALOG ITEMS ACTIVE
            </span>
          </div>

          <div className="p-5 glossy-obsidian-card rounded-2xl">
            <span className="text-[10px] text-[#8da397] uppercase block mb-1">
              SYSTEM INTEGRITY
            </span>
            <span className="font-mono text-2xl font-bold text-white tabular-nums">
              100%
            </span>
            <span className="text-[10px] text-emerald-300 block mt-1 uppercase">
              256-BIT ENCRYPTION SECURED
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#1f1f1f] text-xs overflow-x-auto whitespace-nowrap gap-6 sm:gap-8">
          <button
            onClick={() => {
              playTactileClick();
              setActiveTab('orders');
            }}
            className={`btn-bullet pb-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-colors shrink-0 ${
              activeTab === 'orders'
                ? 'border-white text-white'
                : 'border-transparent text-[#666666] hover:text-white'
            }`}
          >
            <span className="bullet-icon">▪</span>
            <span>ORDERS FULFILLMENT [ {orders.length} ]</span>
          </button>

          <button
            onClick={() => {
              playTactileClick();
              setActiveTab('inventory');
            }}
            className={`btn-bullet pb-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-colors shrink-0 ${
              activeTab === 'inventory'
                ? 'border-white text-white'
                : 'border-transparent text-[#666666] hover:text-white'
            }`}
          >
            <span className="bullet-icon">▪</span>
            <span>INVENTORY MATRIX [ {products.length} ]</span>
          </button>

          <button
            onClick={() => {
              playTactileClick();
              setActiveTab('vouchers');
            }}
            className={`btn-bullet pb-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-colors shrink-0 ${
              activeTab === 'vouchers'
                ? 'border-white text-white'
                : 'border-transparent text-[#666666] hover:text-white'
            }`}
          >
            <span className="bullet-icon">▪</span>
            <span>VOUCHER PROMO ENGINE</span>
          </button>

          <button
            onClick={() => {
              playTactileClick();
              setActiveTab('alerts');
            }}
            className={`btn-bullet pb-3 uppercase font-bold tracking-wider cursor-pointer border-b-2 transition-colors shrink-0 ${
              activeTab === 'alerts'
                ? 'border-white text-white'
                : 'border-transparent text-[#666666] hover:text-white'
            }`}
          >
            <span className="bullet-icon">▪</span>
            <span>
              ALERTS &amp; SMTP{' '}
              {discordReachable === false && autoEmailReachable === false
                ? '[ OFFLINE ]'
                : discordConfigured === true || autoEmailConfigured
                ? '[ ACTIVE ]'
                : '[ SETUP ]'}
            </span>
          </button>
        </div>

        {/* TAB 1: ORDERS FULFILLMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {/* Gmail Client Invoice & Status Mailer Strip */}
            <div className="p-4 sm:p-5 glossy-obsidian-card rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider flex-wrap">
                  <Mail className="w-4 h-4 text-[#74c69d]" />
                  <span
                    className={
                      autoEmailConfigured || gmailTokenReady ? 'text-[#74c69d]' : 'text-white'
                    }
                  >
                    {autoEmailConfigured
                      ? `AUTOMATIC GMAIL SMTP ACTIVE · ${autoEmailSenderHint || 'SERVER'}`
                      : gmailTokenReady && adminUserEmail
                      ? `MANUAL GMAIL CONNECTED · ${adminUserEmail}`
                      : 'AUTO GMAIL NOT CONFIGURED · MANUAL MODE'}
                  </span>
                </div>
                <p className="text-xs text-[#9aa8a0] font-sans leading-relaxed max-w-2xl">
                  {autoEmailConfigured
                    ? '100% automatic mode is live: invoices send silently when clients order, and status emails send automatically whenever you change an order status.'
                    : gmailTokenReady
                    ? 'Add GMAIL_USER and GMAIL_APP_PASSWORD in AI Studio Secrets for 100% zero-popup automatic sending, or use manual confirmation via your connected Google account.'
                    : 'To make client emails 100% automatic without popups, add GMAIL_USER & GMAIL_APP_PASSWORD in Secrets (see Alerts tab), or Sign in with Google for manual sending.'}
                </p>
                {authError && isVerifiedAdmin && (
                  <p className="text-[11px] text-[#ff7777] uppercase">{authError}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-black/45 border border-white/12 text-[11px] text-[#c7d4cd] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={promptEmailOnStatusChange}
                    onChange={(e) => setPromptEmailOnStatusChange(e.target.checked)}
                    className="accent-emerald-400 cursor-pointer"
                  />
                  <span>Auto-email on status change</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    setActiveTab('alerts');
                  }}
                  className={`btn-frosted rounded-xl px-3.5 py-2 text-[11px] uppercase font-bold tracking-wider cursor-pointer ${
                    autoEmailConfigured ? 'text-[#74c69d]' : 'text-[#e0b84c]'
                  }`}
                >
                  {autoEmailConfigured ? 'SMTP Settings' : 'Setup SMTP'}
                </button>

                {!autoEmailConfigured && (!gmailTokenReady ? (
                  <GoogleSignInButton
                    onClick={() => {
                      playTactileClick();
                      onAdminGoogleSignIn();
                    }}
                    disabled={isGmailSigningIn}
                    label={isGmailSigningIn ? 'Connecting...' : 'Sign in with Google'}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playTactileClick();
                      onAdminGoogleSignIn();
                    }}
                    className="btn-frosted rounded-xl px-3.5 py-2 text-[11px] uppercase font-bold tracking-wider text-[#cfe0d7] cursor-pointer"
                  >
                    Switch Gmail
                  </button>
                ))}
              </div>
            </div>

            {/* Filter pills */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
                {['All', 'Confirmed', 'In Production', 'Dispatched', 'Delivered', 'Cancelled'].map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      playTactileClick();
                      setOrderFilter(status);
                    }}
                    className={`rounded-xl px-3 py-1.5 text-[11px] uppercase transition-colors cursor-pointer ${
                      orderFilter === status
                        ? 'btn-frosted-light font-bold'
                        : 'btn-frosted text-[#8da397] hover:text-white'
                    }`}
                  >
                    <span>{status}</span>
                  </button>
                ))}
              </div>

              <div className="text-xs text-[#666666] uppercase">
                SHOWING {filteredOrders.length} DOSSIERS
              </div>
            </div>

            {/* Orders Table */}
            <div className="overflow-x-auto glossy-obsidian-card rounded-2xl">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-black/45 text-[#888888] border-b border-white/12 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">ORDER REF</th>
                    <th className="py-3 px-4">DATE</th>
                    <th className="py-3 px-4">CLIENT</th>
                    <th className="py-3 px-4">ITEMS ALLOCATED</th>
                    <th className="py-3 px-4">TOTAL</th>
                    <th className="py-3 px-4">CURRENT STATUS</th>
                    <th className="py-3 px-4">DISPATCH ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414] text-[#cccccc]">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[#555555] uppercase">
                        NO ORDERS IN "{orderFilter}" FILTER
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr key={order.orderId} className="hover:bg-[#0f0f0f] transition-colors">
                        
                        <td className="py-3 px-4 font-bold text-white">
                          <button
                            onClick={() => {
                              playTactileClick();
                              setOrderAlertFeedback(null);
                              setSelectedOrder(order);
                            }}
                            className="hover:underline flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>{order.orderId}</span>
                            {order.isCloudOrder && (
                              <span className="text-[9px] px-1.5 py-0.5 border border-[#40916c]/60 text-[#74c69d] bg-[#0c1a13] uppercase">
                                LIVE
                              </span>
                            )}
                            <ArrowUpRight className="w-3 h-3 text-[#777777]" />
                          </button>
                        </td>

                        <td className="py-3 px-4 text-[#777777]">{order.date}</td>

                        <td className="py-3 px-4">
                          <div className="font-bold text-white">{order.customer.fullName}</div>
                          <div className="text-[10px] text-[#9bb0a5] truncate max-w-[200px]">
                            {order.customer.email}
                          </div>
                          <div className="text-[10px] text-[#666666]">
                            {order.customer.zilla ? `${order.customer.zilla} Zilla` : order.customer.city}, {order.customer.country}
                          </div>
                          {order.customer.phone && (
                            <div className="text-[10px] text-[#74c69d] font-mono">{order.customer.phone}</div>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          {order.items.length === 0 ? (
                            <span className="text-[#666666]">Sample Order</span>
                          ) : (
                            <div className="space-y-0.5">
                              {order.items.map((it, idx) => (
                                <div key={idx} className="text-[11px]">
                                  {it.quantity}x {it.product.name} ({it.selectedColor} · {it.selectedSize})
                                </div>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-bold text-white tabular-nums">
                            {formatCurrency(order.totalUSD, currency)}
                          </div>
                          <div className="text-[10px] text-[#888888] uppercase mt-0.5">
                            {order.paymentLabel || 'Card'}
                            {order.paymentTxId ? ` · ${order.paymentTxId}` : ''}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span className={`inline-block px-2.5 py-1 text-[10px] uppercase font-bold border ${statusColors[order.status]}`}>
                            {order.status}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <select
                              value={order.status}
                              onChange={(e) => {
                                const nextStatus = e.target.value as Order['status'];
                                playTactileClick();
                                void handleStatusChangeAndNotify(order, nextStatus);
                              }}
                              className="bg-black border border-[#2a2a2a] text-xs text-white p-1 uppercase focus:outline-none focus:border-white cursor-pointer"
                            >
                              <option value="Confirmed">Confirmed</option>
                              <option value="In Production">In Production</option>
                              <option value="Dispatched">Dispatched</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>

                            <button
                              type="button"
                              disabled={sendingOrderEmailId === order.orderId}
                              onClick={() => {
                                playTactileClick();
                                void handleSendInvoice(order);
                              }}
                              className={`px-2 py-1 border text-[10px] uppercase font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50 ${
                                mailedInvoices[order.orderId]
                                  ? 'border-[#40916c]/70 bg-[#0c1a13] text-[#74c69d] hover:border-[#74c69d]'
                                  : 'border-[#2a2a2a] text-[#d0dbd5] hover:border-white hover:text-white'
                              }`}
                              title={
                                mailedInvoices[order.orderId]
                                  ? 'Invoice emailed via Gmail (click to resend)'
                                  : `Email invoice to ${order.customer.email}`
                              }
                            >
                              {mailedInvoices[order.orderId] ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <Mail className="w-3 h-3" />
                              )}
                              <span>
                                {sendingOrderEmailId === order.orderId
                                  ? 'Sending'
                                  : mailedInvoices[order.orderId]
                                  ? 'Mailed'
                                  : 'Invoice'}
                              </span>
                            </button>

                            <button
                              onClick={() => handleCopyTracking(order.trackingNumber)}
                              className="p-1 border border-[#222222] hover:border-white text-[#777777] hover:text-white transition-colors cursor-pointer"
                              title={`Copy Waybill: ${order.trackingNumber}`}
                            >
                              {copiedTracking === order.trackingNumber ? (
                                <Check className="w-3.5 h-3.5 text-white" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          {mailedStatuses[order.orderId] && (
                            <div className="text-[9px] text-[#74c69d] mt-1 uppercase">
                              Mailed: {mailedStatuses[order.orderId]}
                            </div>
                          )}
                        </td>

                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* TAB 2: INVENTORY MATRIX */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center text-xs text-[#777777] uppercase">
              <span>ACTIVE ARCHIVAL SKUS: {products.length}</span>
              <span>TOGGLE TO OVERRIDE PUBLIC STATUS</span>
            </div>

            <div className="overflow-x-auto glossy-obsidian-card rounded-2xl">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-black/45 text-[#888888] border-b border-white/12 uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">SPEC PIECE</th>
                    <th className="py-3 px-4">CATEGORY</th>
                    <th className="py-3 px-4">TEXTILE / GSM</th>
                    <th className="py-3 px-4">UNIT PRICE</th>
                    <th className="py-3 px-4">ALLOCATION STATE</th>
                    <th className="py-3 px-4">INVENTORY ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414] text-[#cccccc]">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-[#0f0f0f] transition-colors">
                      <td className="py-3 px-4 flex items-center gap-3">
                        <div className="w-10 h-12 border border-[#222222] bg-black overflow-hidden shrink-0">
                          <SafeImage
                            src={prod.image}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-bold text-white uppercase">{prod.name}</div>
                          <div className="text-[10px] text-[#666666]">ID: {prod.id}</div>
                        </div>
                      </td>

                      <td className="py-3 px-4 uppercase text-[#888888]">{prod.category}</td>

                      <td className="py-3 px-4">
                        <div className="text-white font-bold">{prod.gsm} GSM</div>
                        <div className="text-[10px] text-[#666666] line-clamp-1">{prod.fabric}</div>
                      </td>

                      <td className="py-3 px-4 font-bold text-white tabular-nums">
                        {formatCurrency(prod.priceUSD, currency)}
                      </td>

                      <td className="py-3 px-4">
                        {prod.inStock ? (
                          <span className="inline-block px-2 py-0.5 text-[10px] border border-white text-white font-bold uppercase">
                            AVAILABLE
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-0.5 text-[10px] border border-[#ff4444] text-[#ff6666] font-bold uppercase">
                            DEPLETED (SOLD OUT)
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <button
                          onClick={() => {
                            playTactileClick();
                            onToggleProductStock(prod.id);
                          }}
                          className={`btn-bullet px-3 py-1.5 border text-xs uppercase font-bold transition-colors cursor-pointer ${
                            prod.inStock
                              ? 'bg-black text-[#ff6666] border-[#ff4444]/60 hover:bg-[#ff4444] hover:text-white'
                              : 'bg-white text-black border-white hover:bg-[#d8d8d8]'
                          }`}
                        >
                          <span className="bullet-icon">▪</span>
                          <span>{prod.inStock ? '[ SET DEPLETED ]' : '[ RESTOCK UNIT ]'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: VOUCHERS */}
        {activeTab === 'vouchers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Create Code Box */}
            <div className="lg:col-span-5 p-6 glossy-obsidian-card rounded-2xl space-y-4">
              <h3 className="font-display text-base font-normal uppercase text-white tracking-wider flex items-center gap-2">
                <Tag className="w-4 h-4 text-emerald-300" />
                <span>Issue Archival Promo Voucher</span>
              </h3>

              <form onSubmit={handleCreateCode} className="space-y-3">
                <div>
                  <label className="block text-[10px] text-[#8da397] uppercase mb-1">Promo Code Key</label>
                  <input
                    type="text"
                    value={newCodeName}
                    onChange={(e) => setNewCodeName(e.target.value)}
                    placeholder="E.G. ATELIER25"
                    className="w-full glossy-obsidian-input rounded-xl p-2.5 text-xs text-white uppercase focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-[#8da397] uppercase mb-1">Discount Rate (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newCodePercent}
                    onChange={(e) => setNewCodePercent(e.target.value)}
                    className="w-full glossy-obsidian-input rounded-xl p-2.5 text-xs text-white uppercase focus:outline-none font-mono"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-frosted-light rounded-xl w-full py-3 text-xs font-bold uppercase tracking-wider justify-center cursor-pointer"
                >
                  <span>Initialize Code</span>
                </button>
              </form>
            </div>

            {/* Existing Codes Table */}
            <div className="lg:col-span-7 glossy-obsidian-card rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-white/12 text-xs font-bold text-white uppercase">
                Active Vault Vouchers
              </div>
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-black/45 text-[#888888] border-b border-white/12 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-4">CODE</th>
                    <th className="py-2.5 px-4">DISCOUNT</th>
                    <th className="py-2.5 px-4">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#cccccc]">
                  {customCodes.map((code) => (
                    <tr key={code.code} className="hover:bg-white/[0.04]">
                      <td className="py-3 px-4 font-bold text-white tracking-widest">{code.code}</td>
                      <td className="py-3 px-4 font-bold text-white">{code.percent}% OFF</td>
                      <td className="py-3 px-4 text-emerald-300 uppercase font-bold">[ ACTIVE ]</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* TAB 4: DISCORD ALERTS */}
        {activeTab === 'alerts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 p-6 glossy-obsidian-card rounded-2xl space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-normal uppercase text-white tracking-wider flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#74c69d]" />
                    <span>Instant Discord Order Notifications</span>
                  </h3>
                  <p className="text-xs text-[#888888] font-sans mt-1 leading-relaxed">
                    Every completed customer order is verified against Firestore and automatically posted to your Discord channel with the order ID, items, total paid, and destination.
                  </p>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border shrink-0 ${
                    discordReachable === false
                      ? 'border-[#ff4444]/60 text-[#ff8888] bg-[#1f0a0a]/80'
                      : discordConfigured
                      ? 'border-[#40916c] text-[#74c69d] bg-[#0c1a13]/80'
                      : 'border-[#c9a227]/60 text-[#e0b84c] bg-[#1a1608]/80'
                  }`}
                >
                  {discordReachable === false
                    ? 'ENDPOINT UNREACHABLE (REDEPLOY REQUIRED)'
                    : discordConfigured === null
                    ? 'CHECKING...'
                    : discordConfigured
                    ? 'WEBHOOK READY'
                    : 'ENV VAR NEEDED'}
                </span>
              </div>

              <div className="p-4 glossy-obsidian-well rounded-xl space-y-3 text-xs font-sans text-[#b5b5b5]">
                <div className="font-mono text-[11px] uppercase text-white font-bold">
                  How to connect your Discord server (30 seconds)
                </div>
                <ol className="list-decimal list-inside space-y-2 leading-relaxed">
                  <li>
                    In Discord, open your target channel → <strong className="text-white">Edit Channel → Integrations → Webhooks → New Webhook</strong>, then click <strong className="text-white">Copy Webhook URL</strong>.
                  </li>
                  <li>
                    Add an environment variable named <code className="font-mono text-[#74c69d] bg-[#0c1a13] px-1.5 py-0.5 rounded">DISCORD_WEBHOOK_URL</code> with that URL in your hosting Secrets (and in <strong className="text-white">Netlify → Site configuration → Environment variables</strong>, then redeploy).
                  </li>
                  <li>
                    Sign in with your Google owner account above and click <strong className="text-white">Send Test Alert</strong> below to verify delivery.
                  </li>
                </ol>
              </div>

              {discordFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs ${
                    discordFeedback.ok
                      ? 'bg-[#0c1a13]/75 border-[#40916c]/60 text-[#74c69d]'
                      : 'bg-[#1f0a0a]/75 border-[#ff4444]/60 text-[#ff8888]'
                  }`}
                >
                  {discordFeedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleTestDiscordAlert}
                  disabled={discordTesting || !isVerifiedAdmin}
                  className="btn-frosted-light rounded-xl px-5 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{discordTesting ? 'SENDING TEST...' : 'Send Test Alert'}</span>
                </button>

                {!isVerifiedAdmin && (
                  <span className="text-[11px] text-[#888888]">
                    Connect your Google owner session ({OWNER_ADMIN_EMAIL}) above to send a test message.
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 p-6 glossy-obsidian-card rounded-2xl space-y-4">
              <div className="text-xs font-bold text-white uppercase tracking-wider">
                Sample Discord Alert Preview
              </div>
              <div className="p-4 bg-[#111214] border-l-4 border-[#e2136e] rounded-r-md space-y-2 font-sans">
                <div className="text-[11px] font-bold text-white flex items-center gap-2">
                  <span>KALMA · Bangladesh Dispatch</span>
                  <span className="text-[9px] px-1 py-0.5 bg-[#5865F2] text-white rounded uppercase">BOT</span>
                </div>
                <div className="text-xs text-[#dbdee1]">
                  <strong>New Order KLM-482910</strong> [BKASH] — ৳14,480 BDT → Banani, Dhaka Zilla, Bangladesh
                </div>
                <div className="p-3 bg-[#1e1f22] rounded border-l-2 border-[#e2136e] space-y-2 text-xs">
                  <div className="font-semibold text-white">Order KLM-482910 · bKash</div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-[#949ba4] block">Amount Paid</span>
                      <span className="text-white">৳14,480 BDT</span>
                    </div>
                    <div>
                      <span className="text-[#949ba4] block">MFS Verification (TrxID)</span>
                      <span className="text-white font-mono">TrxID: 9G7A4K2M1P</span>
                    </div>
                    <div>
                      <span className="text-[#949ba4] block">Location (Zilla)</span>
                      <span className="text-white">Dhaka Zilla, Bangladesh</span>
                    </div>
                    <div>
                      <span className="text-[#949ba4] block">Also Supported</span>
                      <span className="text-[#74c69d]">COD · Nagad · Rocket · Upay · Card</span>
                    </div>
                  </div>
                  <div className="text-[11px]">
                    <span className="text-[#949ba4] block">Items Ordered</span>
                    <span className="text-[#dbdee1]">1x Vortex Modular Storm Parka (Obsidian · L)</span>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-[#777777] font-sans leading-relaxed">
                Color-coded embeds automatically highlight Cash on Delivery collection amounts, bKash/Nagad/Rocket/Upay TrxIDs, card authorizations, and the customer&apos;s Bangladesh Zilla.
              </p>
            </div>

            {/* 100% Automatic Gmail SMTP Setup Card */}
            <div className="lg:col-span-12 p-6 glossy-obsidian-card rounded-2xl space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-normal uppercase text-white tracking-wider flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#74c69d]" />
                    <span>100% Automatic Gmail Invoice &amp; Status Mailer</span>
                  </h3>
                  <p className="text-xs text-[#888888] font-sans mt-1 leading-relaxed">
                    Runs directly from the server with zero Google OAuth popups or confirm dialogs. Clients receive their Kalma invoice the instant they check out, plus live updates whenever you change order status.
                  </p>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border shrink-0 ${
                    autoEmailReachable === false
                      ? 'border-[#ff4444]/60 text-[#ff8888] bg-[#1f0a0a]/80'
                      : autoEmailConfigured
                      ? 'border-[#40916c] text-[#74c69d] bg-[#0c1a13]/80'
                      : 'border-[#c9a227]/60 text-[#e0b84c] bg-[#1a1608]/80'
                  }`}
                >
                  {autoEmailReachable === false
                    ? 'ENDPOINT UNREACHABLE (REDEPLOY REQUIRED)'
                    : autoEmailReachable === null
                    ? 'CHECKING...'
                    : autoEmailConfigured
                    ? `AUTO SMTP READY (${autoEmailSenderHint || 'ACTIVE'})`
                    : 'ENV VARS NEEDED'}
                </span>
              </div>

              <div className="p-4 glossy-obsidian-well rounded-xl space-y-3 text-xs font-sans text-[#b5b5b5]">
                <div className="font-mono text-[11px] uppercase text-white font-bold">
                  How to enable 100% automatic Gmail on AI Studio &amp; Netlify
                </div>
                <ol className="list-decimal list-inside space-y-2 leading-relaxed">
                  <li>
                    In your Google Account (<strong className="text-white">{OWNER_ADMIN_EMAIL}</strong>), turn on <strong className="text-white">2-Step Verification</strong>, then search <strong className="text-white">App passwords</strong> in Google Account Security and generate a 16-letter App Password for <code className="font-mono text-white">Kalma Store</code>.
                  </li>
                  <li>
                    Add{' '}
                    <code className="font-mono text-[#74c69d] bg-[#0c1a13] px-1.5 py-0.5 rounded">GMAIL_USER</code> (your Gmail address) and{' '}
                    <code className="font-mono text-[#74c69d] bg-[#0c1a13] px-1.5 py-0.5 rounded">GMAIL_APP_PASSWORD</code> (the 16-character App Password) in AI Studio <strong className="text-white">Settings → Secrets</strong> AND in{' '}
                    <strong className="text-white">Netlify → Site configuration → Environment variables</strong>.
                  </li>
                  <li>
                    <strong className="text-white">Redeploy your Netlify site</strong> (Netlify Deploys → Trigger deploy) after adding the variables, then click <strong className="text-white">Send Test Auto-Email</strong> below to verify zero-popup delivery with your Kalma logo invoice.
                  </li>
                </ol>
              </div>

              {emailFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs ${
                    emailFeedback.ok
                      ? 'bg-[#0c1a13]/75 border-[#40916c]/60 text-[#74c69d]'
                      : 'bg-[#1f0a0a]/75 border-[#ff4444]/60 text-[#ff8888]'
                  }`}
                >
                  {emailFeedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleTestAutoEmail}
                  disabled={emailTesting || !isVerifiedAdmin}
                  className="btn-frosted-light rounded-xl px-5 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{emailTesting ? 'SENDING TEST EMAIL...' : 'Send Test Auto-Email'}</span>
                </button>

                {!isVerifiedAdmin && (
                  <span className="text-[11px] text-[#888888]">
                    Sign in with Google ({OWNER_ADMIN_EMAIL}) above to send a verification test email.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Selected Order Detail Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/52 backdrop-blur-2xl animate-fade-in font-mono w-full max-w-full overflow-hidden touch-none overscroll-none">
          <div className="relative w-full max-w-lg glossy-obsidian-panel rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5 text-xs overflow-x-hidden max-h-[90vh] overflow-y-auto overscroll-contain touch-pan-y my-auto">
            <div className="relative z-10 flex items-center justify-between border-b border-white/12 pb-3 gap-2">
              <span className="font-bold text-white uppercase truncate">ORDER DOSSIER: {selectedOrder.orderId}</span>
              <button
                onClick={() => setSelectedOrder(null)}
                className="btn-frosted rounded-xl !p-1.5 text-[#9bb0a5] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative z-10 space-y-1.5 min-w-0">
              <div className="text-[#8da397] uppercase text-[10px]">Recipient &amp; Address</div>
              <div className="text-white font-bold truncate">{selectedOrder.customer.fullName}</div>
              {selectedOrder.customer.phone && (
                <div className="text-[#74c69d] font-bold">{selectedOrder.customer.phone}</div>
              )}
              <div className="text-[#aaaaaa] truncate">{selectedOrder.customer.email}</div>
              <div className="text-[#aaaaaa] break-words">
                {selectedOrder.customer.address}, {selectedOrder.customer.city},{' '}
                {selectedOrder.customer.zilla ? `${selectedOrder.customer.zilla} Zilla, ` : ''}
                {selectedOrder.customer.postalCode}, {selectedOrder.customer.country}
              </div>
            </div>

            <div className="relative z-10 space-y-1.5 border-t border-white/10 pt-3 min-w-0">
              <div className="text-[#8da397] uppercase text-[10px]">Payment Verification</div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-white font-bold">
                <span>{selectedOrder.paymentLabel || 'Card Payment'}</span>
                <span className="text-[#74c69d] text-[11px]">
                  {selectedOrder.paymentStatus || 'Paid'}
                </span>
              </div>
              {selectedOrder.paymentTxId && (
                <div className="text-[#cccccc]">
                  TrxID: <span className="text-white font-bold">{selectedOrder.paymentTxId}</span>
                  {selectedOrder.paymentPhone ? ` · Sender: ${selectedOrder.paymentPhone}` : ''}
                </div>
              )}
            </div>

            <div className="relative z-10 space-y-2 border-t border-white/10 pt-3 min-w-0">
              <div className="text-[#8da397] uppercase text-[10px]">Fulfillment Waybill</div>
              <div className="p-2.5 glossy-obsidian-well rounded-xl flex items-center justify-between gap-2 min-w-0">
                <span className="font-bold text-white break-all text-xs">{selectedOrder.trackingNumber}</span>
                <button
                  onClick={() => handleCopyTracking(selectedOrder.trackingNumber)}
                  className="text-white text-[10px] uppercase font-bold hover:underline cursor-pointer shrink-0"
                >
                  COPY
                </button>
              </div>
            </div>

            <div className="relative z-10 border-t border-white/10 pt-3 flex justify-between items-center font-bold text-white text-sm">
              <span>AUTHORIZED SUM:</span>
              <span className="tabular-nums">{formatCurrency(selectedOrder.totalUSD, currency)}</span>
            </div>

            {/* Client Gmail Invoice & Status Actions */}
            <div className="relative z-10 space-y-2 border-t border-white/10 pt-3">
              <div className="text-[#8da397] uppercase text-[10px]">
                Client Gmail Dispatch ({selectedOrder.customer.email})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={sendingOrderEmailId === selectedOrder.orderId}
                  onClick={() => {
                    playTactileClick();
                    void handleSendInvoice(selectedOrder);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-emerald-950/45 border border-emerald-400/45 text-emerald-200 hover:bg-emerald-900/60 font-bold uppercase transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>
                    {sendingOrderEmailId === selectedOrder.orderId
                      ? 'Sending...'
                      : mailedInvoices[selectedOrder.orderId]
                      ? 'Resend Invoice Gmail'
                      : 'Send Invoice Gmail'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    playTactileClick();
                    const latestOrder =
                      orders.find((o) => o.orderId === selectedOrder.orderId) || selectedOrder;
                    if (autoEmailConfigured && isVerifiedAdmin) {
                      const res = await triggerAutoStatusEmail(latestOrder, latestOrder.status);
                      if (res.ok) {
                        playAddedToCartTone();
                        onMarkStatusMailed(latestOrder.orderId, latestOrder.status);
                        onNotifyToast(
                          'Status Auto-Emailed',
                          `${latestOrder.orderId} (${latestOrder.status}) → ${res.to || latestOrder.customer.email}`
                        );
                        return;
                      }
                    }
                    onRequestGmailDraft(
                      buildStatusUpdateEmailDraft(latestOrder, latestOrder.status)
                    );
                  }}
                  className="py-2.5 px-3 rounded-xl bg-white/8 border border-white/25 text-white hover:bg-white/15 font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Mail Status ({selectedOrder.status})</span>
                </button>
              </div>
            </div>

            {isVerifiedAdmin && selectedOrder.isCloudOrder && (
              <div className="relative z-10 space-y-2 border-t border-white/10 pt-3">
                {orderAlertFeedback && (
                  <div
                    className={`p-2.5 rounded-xl border text-[11px] ${
                      orderAlertFeedback.ok
                        ? 'bg-[#0c1a13]/75 border-[#40916c]/60 text-[#74c69d]'
                        : 'bg-[#1f0a0a]/75 border-[#ff4444]/60 text-[#ff8888]'
                    }`}
                  >
                    {orderAlertFeedback.text}
                  </div>
                )}
                <button
                  onClick={() => handleResendOrderDiscord(selectedOrder.orderId)}
                  disabled={resendingOrderAlert}
                  className="w-full py-2.5 rounded-xl bg-[#5865F2]/25 border border-[#5865F2] text-white hover:bg-[#5865F2] font-bold uppercase transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{resendingOrderAlert ? 'SENDING TO DISCORD...' : 'Send to Discord'}</span>
                </button>
              </div>
            )}

            <button
              onClick={() => {
                setOrderAlertFeedback(null);
                setSelectedOrder(null);
              }}
              className="relative z-10 btn-frosted-light rounded-xl w-full py-2.5 font-bold uppercase cursor-pointer"
            >
              Close Dossier
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

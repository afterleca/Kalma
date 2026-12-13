export type Currency = 'BDT' | 'USD' | 'EUR' | 'GBP' | 'JPY';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'rocket' | 'upay' | 'card';

export interface Product {
  id: string;
  name: string;
  category: 'Outerwear' | 'Heavyweight Fleece' | 'Bottoms' | 'Tops' | 'Accessories';
  tagline: string;
  priceUSD: number;
  image: string;
  gallery: string[];
  colors: { name: string; hex: string }[];
  sizes: string[];
  description: string;
  fabric: string;
  gsm: number;
  origin: string;
  care: string[];
  silhouette: string;
  inStock: boolean;
  isNewDrop?: boolean;
}

export interface CartItem {
  id: string; // unique item composite key (productId-color-size)
  product: Product;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
}

export interface OrderCustomer {
  fullName: string;
  email: string;
  phone?: string;
  address: string;
  city: string;
  zilla?: string;
  postalCode: string;
  country: string;
}

export interface Order {
  orderId: string;
  customer: OrderCustomer;
  items: CartItem[];
  subtotalUSD: number;
  discountUSD: number;
  shippingUSD: number;
  totalUSD: number;
  currency: Currency;
  date: string;
  status: 'Confirmed' | 'In Production' | 'Dispatched' | 'Delivered' | 'Cancelled';
  trackingNumber: string;
  paymentMethod?: PaymentMethod;
  paymentLabel?: string;
  paymentStatus?: string;
  paymentPhone?: string;
  paymentTxId?: string;
  paymentAccountMasked?: string;
  shippingMethod?: string;
  isCloudOrder?: boolean;
}

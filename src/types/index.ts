export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'bank_transfer';
export type PaymentStatus = 'Unpaid' | 'Awaiting Verification' | 'Paid';

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  description: string;
  fabricAndCare?: string;
  category: string;
  collections: string[];
  price: number;
  salePrice?: number | null;
  sizes: string[];
  colors: string[];
  images: string[];
  stock: number;
  sku?: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemo?: boolean;
  popularity?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string;
  heroImage: string;
  sortOrder: number;
  isVisible: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  id: string; // `${productId}__${size}__${color}` sanitized
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  salePrice?: number | null;
  size: string;
  color: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  phone: string;
  phoneDigits: string;
  email?: string;
  address: string;
  district: string;
  area: string;
  deliveryInstructions?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  trackingKey: string;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  district: string;
  area: string;
  itemCount: number;
  subtotal: number;
  deliveryCharge: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone?: string;
  defaultAddress?: string;
  defaultDistrict?: string;
  defaultArea?: string;
  role: 'customer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreSettings {
  brandName: string;
  tagline: string;
  logoUrl: string;
  currencyCode: string;
  currencySymbol: string;
  announcementEnabled: boolean;
  announcementText: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaLabel: string;
  heroImage: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  businessAddress: string;
  instagramUrl: string;
  facebookUrl: string;
  tiktokUrl: string;
  insideDhakaCharge: number;
  outsideDhakaCharge: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  bankTransferEnabled: boolean;
  bankAccountName: string;
  bankName: string;
  bankAccountNumber: string;
  bankBranch: string;
  bankRoutingNumber: string;
  shippingPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsPolicy: string;
  faqContent: string;
  updatedAt?: unknown;
}

export const FIELD_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  SLUG_REGEX: /^[a-z0-9-]+$/,
  NAME_MAX: 160,
  DESCRIPTION_MAX: 4000,
  ADDRESS_MAX: 400,
  PHONE_MAX: 24,
  NOTES_MAX: 500,
} as const;

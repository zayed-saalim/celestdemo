import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  CartItem,
  Collection,
  Order,
  OrderItem,
  OrderStatus,
  OrderTracking,
  PaymentMethod,
  PaymentStatus,
  Product,
  StoreSettings,
  UserProfile,
} from '../types';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_COLLECTIONS,
  DEFAULT_STORE_SETTINGS,
  SAMPLE_PRODUCTS,
} from '../data/defaults';

export function formatBDT(amount: number, symbol = '৳'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${symbol} ${safe.toLocaleString('en-BD')}`;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '').slice(0, 20);
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now()}`;
}

export function slugify(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return cleaned || `item-${Date.now()}`;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CEL-${y}${m}${d}-${rand}`;
}

export async function compressImageFileToDataUrl(file: File, maxWidth = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUrl.length > 220000) {
          resolve(canvas.toDataURL('image/jpeg', 0.58));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// --- Real-time Subscriptions ---

export function subscribeProducts(onData: (products: Product[]) => void): Unsubscribe {
  const path = 'products';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as Product));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeCollections(onData: (collections: Collection[]) => void): Unsubscribe {
  const path = 'collections';
  const q = query(collection(db, path), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as Collection));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeStoreSettings(onData: (settings: StoreSettings | null) => void): Unsubscribe {
  const path = 'store_settings/main';
  return onSnapshot(
    doc(db, 'store_settings', 'main'),
    (snapshot) => {
      if (snapshot.exists()) {
        onData(snapshot.data() as StoreSettings);
      } else {
        onData(null);
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeUserOrders(
  userId: string,
  onData: (orders: Order[]) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(
    collection(db, path),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as Order));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeAllOrders(onData: (orders: Order[]) => void): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as Order));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeUserCart(userId: string, onData: (items: CartItem[]) => void): Unsubscribe {
  const path = `users/${userId}/cart`;
  return onSnapshot(
    collection(db, 'users', userId, 'cart'),
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as CartItem));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeUserWishlist(
  userId: string,
  onData: (productIds: string[]) => void
): Unsubscribe {
  const path = `users/${userId}/wishlist`;
  return onSnapshot(
    collection(db, 'users', userId, 'wishlist'),
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.id);
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

// --- Admin / Catalog Mutations ---

export async function checkAdminStatus(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (email === BOOTSTRAPPED_ADMIN_EMAIL && emailVerified === true) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertProduct(product: Product, isNew: boolean): Promise<void> {
  const cleanId = sanitizeId(product.id);
  const path = `products/${cleanId}`;
  const cleanSlug = slugify(product.slug || product.name);
  const payload = {
    id: cleanId,
    slug: cleanSlug,
    name: product.name.trim().slice(0, 160),
    subtitle: (product.subtitle || '').trim().slice(0, 200),
    description: product.description.trim().slice(0, 4000),
    fabricAndCare: (product.fabricAndCare || '').trim().slice(0, 1500),
    category: product.category.trim().slice(0, 80),
    collections: product.collections.map((c) => c.trim().slice(0, 80)).slice(0, 12),
    price: Math.max(1, Number(product.price)),
    salePrice:
      product.salePrice !== null && product.salePrice !== undefined && Number(product.salePrice) > 0
        ? Number(product.salePrice)
        : null,
    sizes: (product.sizes.length ? product.sizes : ['Free Size']).map((s) => s.trim().slice(0, 30)).slice(0, 15),
    colors: (product.colors.length ? product.colors : ['Ivory']).map((c) => c.trim().slice(0, 40)).slice(0, 15),
    images: product.images.filter(Boolean).slice(0, 8),
    stock: Math.max(0, Math.round(Number(product.stock))),
    sku: (product.sku || '').trim().slice(0, 64),
    isAvailable: Boolean(product.isAvailable),
    isFeatured: Boolean(product.isFeatured),
    isBestSeller: Boolean(product.isBestSeller),
    isNewArrival: Boolean(product.isNewArrival),
    isDemo: Boolean(product.isDemo),
    popularity: Math.max(0, Math.round(Number(product.popularity || 0))),
    createdAt: isNew ? serverTimestamp() : product.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', cleanId), payload);
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCollection(col: Collection, isNew: boolean): Promise<void> {
  const cleanId = sanitizeId(col.id);
  const path = `collections/${cleanId}`;
  const payload = {
    id: cleanId,
    slug: slugify(col.slug || col.name),
    name: col.name.trim().slice(0, 100),
    description: col.description.trim().slice(0, 1000),
    heroImage: col.heroImage.trim(),
    sortOrder: Math.max(0, Math.round(Number(col.sortOrder || 0))),
    isVisible: Boolean(col.isVisible),
    createdAt: isNew ? serverTimestamp() : col.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'collections', cleanId), payload);
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCollection(collectionId: string): Promise<void> {
  const path = `collections/${collectionId}`;
  try {
    await deleteDoc(doc(db, 'collections', collectionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'store_settings/main';
  const payload = {
    brandName: (settings.brandName || 'CELESTA BD').trim().slice(0, 80),
    tagline: (settings.tagline || '').trim().slice(0, 120),
    logoUrl: (settings.logoUrl || '').trim().slice(0, 250000),
    currencyCode: (settings.currencyCode || 'BDT').trim().slice(0, 10),
    currencySymbol: (settings.currencySymbol || '৳').trim().slice(0, 6),
    announcementEnabled: Boolean(settings.announcementEnabled),
    announcementText: (settings.announcementText || '').trim().slice(0, 220),
    heroHeadline: (settings.heroHeadline || '').trim().slice(0, 160),
    heroSubheadline: (settings.heroSubheadline || '').trim().slice(0, 320),
    heroCtaLabel: (settings.heroCtaLabel || '').trim().slice(0, 40),
    heroImage: (settings.heroImage || '').trim().slice(0, 250000),
    supportEmail: (settings.supportEmail || '').trim().slice(0, 254),
    supportPhone: (settings.supportPhone || '').trim().slice(0, 30),
    whatsappNumber: (settings.whatsappNumber || '').trim().slice(0, 30),
    businessAddress: (settings.businessAddress || '').trim().slice(0, 300),
    instagramUrl: (settings.instagramUrl || '').trim().slice(0, 300),
    facebookUrl: (settings.facebookUrl || '').trim().slice(0, 300),
    tiktokUrl: (settings.tiktokUrl || '').trim().slice(0, 300),
    insideDhakaCharge: Math.max(0, Number(settings.insideDhakaCharge || 0)),
    outsideDhakaCharge: Math.max(0, Number(settings.outsideDhakaCharge || 0)),
    freeShippingThreshold: Math.max(0, Number(settings.freeShippingThreshold || 0)),
    codEnabled: Boolean(settings.codEnabled),
    bankTransferEnabled: Boolean(settings.bankTransferEnabled),
    bankAccountName: (settings.bankAccountName || '').trim().slice(0, 160),
    bankName: (settings.bankName || '').trim().slice(0, 160),
    bankAccountNumber: (settings.bankAccountNumber || '').trim().slice(0, 80),
    bankBranch: (settings.bankBranch || '').trim().slice(0, 160),
    bankRoutingNumber: (settings.bankRoutingNumber || '').trim().slice(0, 60),
    shippingPolicy: (settings.shippingPolicy || '').slice(0, 8000),
    returnPolicy: (settings.returnPolicy || '').slice(0, 8000),
    privacyPolicy: (settings.privacyPolicy || '').slice(0, 8000),
    termsPolicy: (settings.termsPolicy || '').slice(0, 8000),
    faqContent: (settings.faqContent || '').slice(0, 8000),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'store_settings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleCatalogToFirestore(): Promise<void> {
  const batch = writeBatch(db);
  for (const col of DEFAULT_COLLECTIONS) {
    batch.set(doc(db, 'collections', col.id), {
      ...col,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const prod of SAMPLE_PRODUCTS) {
    batch.set(doc(db, 'products', prod.id), {
      ...prod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  batch.set(doc(db, 'store_settings', 'main'), {
    ...DEFAULT_STORE_SETTINGS,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products/collections/store_settings');
  }
}

export async function clearDemoProductsFromFirestore(): Promise<number> {
  const path = 'products';
  try {
    const snap = await getDocs(query(collection(db, path), where('isDemo', '==', true)));
    if (snap.empty) return 0;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Orders & Tracking ---

export interface PlaceOrderInput {
  userId: string;
  customerName: string;
  phone: string;
  email?: string;
  address: string;
  district: string;
  area: string;
  deliveryInstructions?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
}

export async function placeOrderAtomic(input: PlaceOrderInput): Promise<Order> {
  const orderId = sanitizeId(`ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const orderNumber = generateOrderNumber();
  const phoneDigits = normalizePhoneDigits(input.phone);
  if (phoneDigits.length < 6) {
    throw new Error('Please enter a valid phone number.');
  }
  const trackingKey = `${orderNumber}_${phoneDigits}`;
  const itemCount = input.items.reduce((sum, item) => sum + item.quantity, 0);

  const orderDoc = {
    id: orderId,
    orderNumber,
    userId: input.userId,
    customerName: input.customerName.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 24),
    phoneDigits,
    email: (input.email || '').trim().slice(0, 254),
    address: input.address.trim().slice(0, 400),
    district: input.district.trim().slice(0, 80),
    area: input.area.trim().slice(0, 120),
    deliveryInstructions: (input.deliveryInstructions || '').trim().slice(0, 500),
    items: input.items.slice(0, 50),
    subtotal: Number(input.subtotal),
    deliveryCharge: Number(input.deliveryCharge),
    discount: 0,
    total: Number(input.total),
    paymentMethod: input.paymentMethod,
    paymentStatus: 'Unpaid' as PaymentStatus,
    status: 'Pending' as OrderStatus,
    trackingKey,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const trackingDoc = {
    orderId,
    orderNumber,
    status: 'Pending' as OrderStatus,
    district: orderDoc.district,
    area: orderDoc.area,
    itemCount: Math.max(1, Math.round(itemCount)),
    subtotal: orderDoc.subtotal,
    deliveryCharge: orderDoc.deliveryCharge,
    discount: 0,
    total: orderDoc.total,
    paymentMethod: orderDoc.paymentMethod,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', orderId), orderDoc);
  batch.set(doc(db, 'order_tracking', trackingKey), trackingDoc);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }

  return {
    ...orderDoc,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function lookupOrderTracking(
  orderNumber: string,
  phone: string
): Promise<OrderTracking | null> {
  const cleanOrderNumber = orderNumber.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const phoneDigits = normalizePhoneDigits(phone);
  if (!cleanOrderNumber || phoneDigits.length < 6) {
    return null;
  }
  const trackingKey = `${cleanOrderNumber}_${phoneDigits}`;
  const path = `order_tracking/${trackingKey}`;
  try {
    const snap = await getDoc(doc(db, 'order_tracking', trackingKey));
    if (!snap.exists()) return null;
    return snap.data() as OrderTracking;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateOrderStatusAtomic(
  orderId: string,
  trackingKey: string,
  status: OrderStatus,
  paymentStatus: PaymentStatus,
  adminNotes: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', orderId), {
    status,
    paymentStatus,
    adminNotes: adminNotes.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'order_tracking', trackingKey), {
    status,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function cancelOwnOrderAtomic(orderId: string, trackingKey: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', orderId), {
    status: 'Cancelled',
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'order_tracking', trackingKey), {
    status: 'Cancelled',
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

// --- User Profile, Cart & Wishlist ---

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string | null
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile = {
      uid,
      email: email.slice(0, 254),
      fullName: (displayName || email.split('@')[0] || 'Guest').slice(0, 120),
      phone: '',
      defaultAddress: '',
      defaultDistrict: 'Dhaka',
      defaultArea: '',
      role: 'customer' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Pick<UserProfile, 'fullName' | 'phone' | 'defaultAddress' | 'defaultDistrict' | 'defaultArea'>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: (updates.fullName || 'Customer').trim().slice(0, 120),
      phone: (updates.phone || '').trim().slice(0, 24),
      defaultAddress: (updates.defaultAddress || '').trim().slice(0, 400),
      defaultDistrict: (updates.defaultDistrict || '').trim().slice(0, 80),
      defaultArea: (updates.defaultArea || '').trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncCartItemToFirestore(userId: string, item: CartItem): Promise<void> {
  const cleanItemId = sanitizeId(item.id);
  const path = `users/${userId}/cart/${cleanItemId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'cart', cleanItemId), {
      productId: sanitizeId(item.productId),
      slug: item.slug.slice(0, 140),
      name: item.name.slice(0, 160),
      image: item.image.slice(0, 150000),
      price: Number(item.price),
      salePrice: item.salePrice ?? null,
      size: item.size.slice(0, 40),
      color: item.color.slice(0, 40),
      quantity: Math.min(20, Math.max(1, Math.round(item.quantity))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCartItemFromFirestore(userId: string, itemId: string): Promise<void> {
  const cleanItemId = sanitizeId(itemId);
  const path = `users/${userId}/cart/${cleanItemId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'cart', cleanItemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearUserCartInFirestore(userId: string): Promise<void> {
  const path = `users/${userId}/cart`;
  try {
    const snap = await getDocs(collection(db, 'users', userId, 'cart'));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleWishlistInFirestore(
  userId: string,
  productId: string,
  currentlySaved: boolean
): Promise<void> {
  const cleanId = sanitizeId(productId);
  const path = `users/${userId}/wishlist/${cleanId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'users', userId, 'wishlist', cleanId));
    } else {
      await setDoc(doc(db, 'users', userId, 'wishlist', cleanId), {
        productId: cleanId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Newsletter & Contact ---

export async function subscribeNewsletter(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 254);
  const subId = sanitizeId(cleanEmail.replace(/[@.]/g, '_'));
  const path = `newsletter_subscribers/${subId}`;
  try {
    await setDoc(doc(db, 'newsletter_subscribers', subId), {
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitContactMessage(data: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const msgId = sanitizeId(`msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `contact_messages/${msgId}`;
  try {
    await setDoc(doc(db, 'contact_messages', msgId), {
      name: data.name.trim().slice(0, 120),
      email: data.email.trim().slice(0, 254),
      phone: (data.phone || '').trim().slice(0, 24),
      subject: data.subject.trim().slice(0, 160),
      message: data.message.trim().slice(0, 2500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

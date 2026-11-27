import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  DEFAULT_COLLECTIONS,
  DEFAULT_STORE_SETTINGS,
  SAMPLE_PRODUCTS,
} from '../data/defaults';
import {
  checkAdminStatus,
  clearUserCartInFirestore,
  ensureUserProfile,
  removeCartItemFromFirestore,
  sanitizeId,
  subscribeCollections,
  subscribeProducts,
  subscribeStoreSettings,
  subscribeUserCart,
  subscribeUserWishlist,
  syncCartItemToFirestore,
  toggleWishlistInFirestore,
} from '../lib/storeService';
import { CartItem, Collection, Product, StoreSettings, UserProfile } from '../types';

const GUEST_CART_KEY = 'celesta_bd_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'celesta_bd_guest_wishlist_v1';

interface StoreContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  products: Product[];
  collections: Collection[];
  storeSettings: StoreSettings;
  catalogLoaded: boolean;
  isUsingDemoCatalog: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  wishlistIds: string[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  addToCart: (product: Product, size: string, color: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function readGuestStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [dbCollections, setDbCollections] = useState<Collection[]>([]);
  const [dbSettings, setDbSettings] = useState<StoreSettings | null>(null);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [collectionsLoaded, setCollectionsLoaded] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => readGuestStorage<CartItem[]>(GUEST_CART_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readGuestStorage<string[]>(GUEST_WISHLIST_KEY, [])
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Subscribe to public storefront catalog
  useEffect(() => {
    const unsubProducts = subscribeProducts((list) => {
      setDbProducts(list);
      setProductsLoaded(true);
    });
    const unsubCollections = subscribeCollections((list) => {
      setDbCollections(list);
      setCollectionsLoaded(true);
    });
    const unsubSettings = subscribeStoreSettings((settings) => {
      setDbSettings(settings);
    });
    return () => {
      unsubProducts();
      unsubCollections();
      unsubSettings();
    };
  }, []);

  // Auth listener & user data sync
  useEffect(() => {
    let unsubCart: (() => void) | undefined;
    let unsubWishlist: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubCart) unsubCart();
      if (unsubWishlist) unsubWishlist();

      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const adminFlag = await checkAdminStatus(
            firebaseUser.uid,
            firebaseUser.email,
            firebaseUser.emailVerified
          );
          setIsAdmin(adminFlag);

          if (firebaseUser.email && firebaseUser.emailVerified) {
            const profile = await ensureUserProfile(
              firebaseUser.uid,
              firebaseUser.email,
              firebaseUser.displayName
            );
            setUserProfile(profile);

            // Merge any guest cart items into Firestore cart once
            const guestCart = readGuestStorage<CartItem[]>(GUEST_CART_KEY, []);
            if (guestCart.length > 0) {
              await Promise.all(guestCart.map((item) => syncCartItemToFirestore(firebaseUser.uid, item)));
              localStorage.removeItem(GUEST_CART_KEY);
            }

            unsubCart = subscribeUserCart(firebaseUser.uid, (items) => {
              setCart(items);
            });
            unsubWishlist = subscribeUserWishlist(firebaseUser.uid, (ids) => {
              setWishlistIds(ids);
            });
          }
        } catch (err) {
          console.error('Error hydrating user session:', err);
        }
      } else {
        setIsAdmin(false);
        setUserProfile(null);
        setCart(readGuestStorage<CartItem[]>(GUEST_CART_KEY, []));
        setWishlistIds(readGuestStorage<string[]>(GUEST_WISHLIST_KEY, []));
      }
      setAuthReady(true);
    });

    return () => {
      unsubAuth();
      if (unsubCart) unsubCart();
      if (unsubWishlist) unsubWishlist();
    };
  }, []);

  // Persist guest cart & wishlist
  useEffect(() => {
    if (!user) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    }
  }, [cart, user]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlistIds));
    }
  }, [wishlistIds, user]);

  const isUsingDemoCatalog = productsLoaded && dbProducts.length === 0;
  const products = useMemo(
    () => (dbProducts.length > 0 ? dbProducts : productsLoaded ? SAMPLE_PRODUCTS : []),
    [dbProducts, productsLoaded]
  );
  const collections = useMemo(
    () => (dbCollections.length > 0 ? dbCollections : collectionsLoaded ? DEFAULT_COLLECTIONS : []),
    [dbCollections, collectionsLoaded]
  );
  const storeSettings = useMemo(() => dbSettings || DEFAULT_STORE_SETTINGS, [dbSettings]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const unit = item.salePrice && item.salePrice > 0 ? item.salePrice : item.price;
        return sum + unit * item.quantity;
      }, 0),
    [cart]
  );

  const addToCart = (
    product: Product,
    size: string,
    color: string,
    quantity = 1,
    openDrawer = true
  ) => {
    if (!product.isAvailable || product.stock <= 0) {
      showToast('This piece is currently out of stock.');
      return;
    }
    const itemId = sanitizeId(`${product.id}__${size}__${color}`);
    const existing = cart.find((c) => c.id === itemId);
    const nextQty = Math.min(20, Math.min(product.stock, (existing?.quantity || 0) + quantity));
    const nextItem: CartItem = {
      id: itemId,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0] || '',
      price: product.price,
      salePrice: product.salePrice ?? null,
      size,
      color,
      quantity: nextQty,
    };

    if (user && user.emailVerified) {
      void syncCartItemToFirestore(user.uid, nextItem);
    } else {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.id === itemId);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = nextItem;
          return updated;
        }
        return [...prev, nextItem];
      });
    }

    if (openDrawer) {
      setIsCartOpen(true);
    } else {
      showToast(`${product.name} added to your bag.`);
    }
  };

  const updateCartQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    const existing = cart.find((c) => c.id === itemId);
    if (!existing) return;
    const boundedQty = Math.min(20, Math.max(1, quantity));
    const updatedItem = { ...existing, quantity: boundedQty };
    if (user && user.emailVerified) {
      void syncCartItemToFirestore(user.uid, updatedItem);
    } else {
      setCart((prev) => prev.map((c) => (c.id === itemId ? updatedItem : c)));
    }
  };

  const removeFromCart = (itemId: string) => {
    if (user && user.emailVerified) {
      void removeCartItemFromFirestore(user.uid, itemId);
    } else {
      setCart((prev) => prev.filter((c) => c.id !== itemId));
    }
  };

  const clearCart = () => {
    if (user && user.emailVerified) {
      void clearUserCartInFirestore(user.uid);
    }
    setCart([]);
    localStorage.removeItem(GUEST_CART_KEY);
  };

  const toggleWishlist = (productId: string) => {
    const exists = wishlistIds.includes(productId);
    if (user && user.emailVerified) {
      void toggleWishlistInFirestore(user.uid, productId, exists);
    } else {
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
    }
    showToast(exists ? 'Removed from wishlist.' : 'Saved to your wishlist.');
  };

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signOutUser = async () => {
    await signOut(auth);
    showToast('Signed out.');
  };

  const value: StoreContextValue = {
    user,
    userProfile,
    isAdmin,
    authReady,
    products,
    collections,
    storeSettings,
    catalogLoaded: productsLoaded && collectionsLoaded,
    isUsingDemoCatalog,
    cart,
    cartCount,
    cartSubtotal,
    wishlistIds,
    isCartOpen,
    setIsCartOpen,
    isSearchOpen,
    setIsSearchOpen,
    toastMessage,
    showToast,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    signInWithGoogle,
    signOutUser,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

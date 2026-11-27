import React, { useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  clearDemoProductsFromFirestore,
  compressImageFileToDataUrl,
  deleteCollection,
  deleteProduct,
  formatBDT,
  sanitizeId,
  saveStoreSettings,
  seedSampleCatalogToFirestore,
  slugify,
  subscribeAllOrders,
  updateOrderStatusAtomic,
  upsertCollection,
  upsertProduct,
} from '../lib/storeService';
import {
  Collection,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  StoreSettings,
} from '../types';
import { IMAGES } from '../data/defaults';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

type AdminTab = 'overview' | 'products' | 'collections' | 'orders' | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['Unpaid', 'Awaiting Verification', 'Paid'];

function createEmptyProduct(): Product {
  return {
    id: sanitizeId(`prod_${Date.now()}`),
    slug: '',
    name: '',
    subtitle: '',
    description: '',
    fabricAndCare: '',
    category: 'Traditional Wear',
    collections: ['traditional-wear'],
    price: 0,
    salePrice: null,
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Warm Ivory'],
    images: [IMAGES.jamdaniIvory],
    stock: 10,
    sku: '',
    isAvailable: true,
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: true,
    isDemo: false,
    popularity: 0,
  };
}

function createEmptyCollection(): Collection {
  return {
    id: sanitizeId(`col_${Date.now()}`),
    slug: '',
    name: '',
    description: '',
    heroImage: IMAGES.traditionalWear,
    sortOrder: 5,
    isVisible: true,
  };
}

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    isAdmin,
    authReady,
    products,
    collections,
    storeSettings,
    isUsingDemoCatalog,
    signInWithGoogle,
    signOutUser,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [sizesInput, setSizesInput] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');

  // Collection Form State
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [isNewCollection, setIsNewCollection] = useState(false);
  const [savingCollection, setSavingCollection] = useState(false);

  // Order Management State
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderStatus>('Pending');
  const [paymentStatusDraft, setPaymentStatusDraft] = useState<PaymentStatus>('Unpaid');
  const [adminNotesDraft, setAdminNotesDraft] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Settings State
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    const unsub = subscribeAllOrders(setOrders);
    return () => unsub();
  }, [authReady, user, isAdmin]);

  // Computed KPIs
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = validOrders.reduce((s, o) => s + (o.total || 0), 0);
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const lowStockProducts = products.filter((p) => !p.isDemo && p.stock <= 5).length;
    return {
      totalOrders: orders.length,
      totalRevenue,
      pendingOrders,
      completedOrders,
      totalProducts: products.filter((p) => !p.isDemo || !isUsingDemoCatalog).length,
      lowStockProducts,
    };
  }, [orders, products, isUsingDemoCatalog]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'All' && o.status !== orderStatusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.district.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const symbol = storeSettings.currencySymbol || '৳';

  // --- Handlers ---

  const openProductEditor = (prod: Product | null) => {
    if (prod) {
      setEditingProduct({ ...prod });
      setIsNewProduct(false);
      setSizesInput(prod.sizes.join(', '));
      setColorsInput(prod.colors.join(', '));
    } else {
      const fresh = createEmptyProduct();
      setEditingProduct(fresh);
      setIsNewProduct(true);
      setSizesInput(fresh.sizes.join(', '));
      setColorsInput(fresh.colors.join(', '));
    }
    setNewImageUrl('');
  };

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !editingProduct) return;
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files).slice(0, 4)) {
        const dataUrl = await compressImageFileToDataUrl(file);
        uploaded.push(dataUrl);
      }
      setEditingProduct({
        ...editingProduct,
        images: [...editingProduct.images, ...uploaded].slice(0, 8),
      });
      showToast(`${uploaded.length} image(s) added.`);
    } catch {
      showToast('Failed to process uploaded image.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name.trim() || editingProduct.price <= 0) {
      showToast('Please provide a product title and valid BDT price.');
      return;
    }
    if (editingProduct.images.length === 0) {
      showToast('Please include at least one product image.');
      return;
    }
    setSavingProduct(true);
    try {
      const sizes = sizesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const colors = colorsInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      await upsertProduct(
        {
          ...editingProduct,
          slug: slugify(editingProduct.slug || editingProduct.name),
          sizes: sizes.length ? sizes : ['Free Size'],
          colors: colors.length ? colors : ['Ivory'],
          isDemo: false,
        },
        isNewProduct
      );
      showToast(isNewProduct ? 'Product added to store.' : 'Product updated.');
      setEditingProduct(null);
    } catch (err) {
      console.error(err);
      showToast('Failed to save product. Check fields and permissions.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProduct(id);
      setConfirmDeleteProdId(null);
      showToast('Product deleted.');
    } catch {
      showToast('Could not delete product.');
    }
  };

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollection) return;
    if (!editingCollection.name.trim()) {
      showToast('Collection name is required.');
      return;
    }
    setSavingCollection(true);
    try {
      await upsertCollection(
        {
          ...editingCollection,
          slug: slugify(editingCollection.slug || editingCollection.name),
        },
        isNewCollection
      );
      showToast('Collection saved.');
      setEditingCollection(null);
    } catch {
      showToast('Failed to save collection.');
    } finally {
      setSavingCollection(false);
    }
  };

  const handleSaveOrderUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    try {
      await updateOrderStatusAtomic(
        selectedOrder.id,
        selectedOrder.trackingKey,
        orderStatusDraft,
        paymentStatusDraft,
        adminNotesDraft
      );
      showToast(`Order ${selectedOrder.orderNumber} updated to ${orderStatusDraft}.`);
      setSelectedOrder(null);
    } catch {
      showToast('Failed to update order status.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettings(settingsDraft);
      showToast('Store settings saved.');
    } catch {
      showToast('Failed to save store settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedSampleCatalogToFirestore();
      showToast('Sample catalog and default settings initialized in Firestore.');
    } catch {
      showToast('Could not initialize sample catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleClearDemo = async () => {
    setSeeding(true);
    try {
      const removed = await clearDemoProductsFromFirestore();
      showToast(`Removed ${removed} sample product(s).`);
    } catch {
      showToast('Could not clear sample products.');
    } finally {
      setSeeding(false);
    }
  };

  const handleDownloadSitemap = () => {
    const origin = window.location.origin;
    const urls = [
      '/',
      '/shop',
      '/about',
      '/contact',
      '/track-order',
      '/faq',
      '/shipping-policy',
      '/return-policy',
      '/privacy-policy',
      '/terms',
      ...collections.map((c) => `/collections/${c.slug}`),
      ...products.map((p) => `/product/${p.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${origin}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Auth Gate ---
  if (!authReady) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center text-sm text-[#5E5B55]">
        Verifying administrator session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-20">
        <SeoHead title="Admin Sign In | CELESTA BD" description="Administrator portal" noIndex />
        <div className="bg-white border border-[#E9E1D5] p-8 text-center space-y-5">
          <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55]">CELESTA Management</p>
          <h1 className="font-serif text-3xl text-[#191919]">Administrator Sign In</h1>
          <p className="text-sm text-[#5E5B55]">
            Sign in with your authorized administrator Google account to manage products,
            collections, orders, and store configuration.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20">
        <SeoHead title="Access Restricted | CELESTA BD" description="Administrator portal" noIndex />
        <div className="bg-white border border-[#E9E1D5] p-8 text-center space-y-4">
          <p className="text-xs tracking-[0.2em] uppercase text-[#8B3A3A]">Access Restricted</p>
          <h1 className="font-serif text-3xl text-[#191919]">Administrator Access Required</h1>
          <p className="text-sm text-[#5E5B55] leading-relaxed">
            You are signed in as <strong>{user.email}</strong> (UID:{' '}
            <code className="font-mono text-xs">{user.uid}</code>), which is not registered in the
            store administrators list.
          </p>
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="px-6 py-2.5 border border-[#191919] text-xs tracking-[0.14em] uppercase"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-10 lg:py-14">
      <SeoHead
        title="Admin Dashboard | CELESTA BD"
        description="Manage CELESTA BD catalog, orders, and store configuration."
        path="/admin"
        noIndex
      />

      {/* Admin Header */}
      <div className="pb-6 border-b border-[#E9E1D5] mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#9E7B3B] mb-1">
            House Administration
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#191919]">CELESTA Dashboard</h1>
          <p className="text-xs text-[#5E5B55] mt-1">Signed in as {user.email}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['overview', 'products', 'collections', 'orders', 'settings'] as AdminTab[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-xs tracking-[0.14em] uppercase border transition-colors ${
                  activeTab === tab
                    ? 'bg-[#191919] text-white border-[#191919]'
                    : 'bg-white text-[#191919] border-[#D8CFC2] hover:border-[#191919]'
                }`}
              >
                {tab}
              </button>
            )
          )}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' ? (
        <div className="space-y-10">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Orders', value: metrics.totalOrders },
              { label: 'Revenue (Valid)', value: formatBDT(metrics.totalRevenue, symbol) },
              { label: 'Pending Orders', value: metrics.pendingOrders },
              { label: 'Delivered Orders', value: metrics.completedOrders },
              { label: 'Total Products', value: metrics.totalProducts },
              { label: 'Low Stock (<=5)', value: metrics.lowStockProducts },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E9E1D5] p-5">
                <p className="text-[11px] tracking-[0.14em] uppercase text-[#5E5B55]">
                  {kpi.label}
                </p>
                <p className="font-serif text-2xl sm:text-3xl text-[#191919] mt-2 tabular-nums">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Catalog Initialization Banner */}
          <div className="bg-white border border-[#E9E1D5] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl text-[#191919]">Catalog &amp; Launch Readiness</h2>
              <p className="text-sm text-[#5E5B55] mt-1">
                {isUsingDemoCatalog
                  ? 'Your Firestore database currently has no live products. Initialize the sample luxury catalog to test live CRUD, or add your own products directly.'
                  : 'Your storefront is running live on Cloud Firestore.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedCatalog()}
                className="px-5 py-2.5 bg-[#191919] text-white text-xs tracking-[0.14em] uppercase disabled:opacity-50"
              >
                {seeding ? 'Working...' : 'Initialize Sample Catalog'}
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleClearDemo()}
                className="px-5 py-2.5 border border-[#D8CFC2] text-[#191919] text-xs tracking-[0.14em] uppercase hover:border-[#191919]"
              >
                Remove Sample Items
              </button>
            </div>
          </div>

          {/* Recent Orders */}
          <div className="bg-white border border-[#E9E1D5] p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E9E1D5]">
              <h2 className="font-serif text-2xl text-[#191919]">Recent Orders</h2>
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className="text-xs tracking-[0.14em] uppercase text-[#191919] underline underline-offset-4"
              >
                Manage All Orders
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-[#5E5B55] py-6 text-center">No orders placed yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#E9E1D5] text-[#5E5B55] uppercase tracking-[0.12em]">
                      <th className="py-3 pr-4">Order #</th>
                      <th className="py-3 pr-4">Customer</th>
                      <th className="py-3 pr-4">District</th>
                      <th className="py-3 pr-4">Payment</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E1D5]/60">
                    {orders.slice(0, 6).map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#F8F6F0]/60">
                        <td className="py-3 pr-4 font-mono font-medium">{ord.orderNumber}</td>
                        <td className="py-3 pr-4">{ord.customerName}</td>
                        <td className="py-3 pr-4">{ord.district}</td>
                        <td className="py-3 pr-4 uppercase">{ord.paymentMethod}</td>
                        <td className="py-3 pr-4">{ord.status}</td>
                        <td className="py-3 text-right font-medium">
                          {formatBDT(ord.total, symbol)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* PRODUCTS TAB */}
      {activeTab === 'products' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products by name, category, SKU..."
              className="w-full sm:w-80 px-3.5 py-2.5 bg-white border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
            />
            <button
              type="button"
              onClick={() => openProductEditor(null)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#191919] text-white text-xs tracking-[0.14em] uppercase"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>

          <div className="bg-white border border-[#E9E1D5] overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E9E1D5] text-[#5E5B55] uppercase tracking-[0.12em]">
                  <th className="p-4">Product</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1D5]/60">
                {filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={p.images[0]}
                          alt={p.name}
                          className="w-11 h-14 object-cover bg-[#E9E1D5]/40 shrink-0"
                        />
                        <div>
                          <p className="font-serif text-base text-[#191919]">{p.name}</p>
                          <p className="text-[11px] text-[#5E5B55]">
                            {p.sku || p.slug} {p.isDemo ? '· Sample Preview' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">{p.category}</td>
                    <td className="p-4">
                      {p.salePrice ? (
                        <span>
                          {formatBDT(p.salePrice, symbol)}{' '}
                          <span className="line-through text-[#777777]">
                            {formatBDT(p.price, symbol)}
                          </span>
                        </span>
                      ) : (
                        formatBDT(p.price, symbol)
                      )}
                    </td>
                    <td className="p-4">{p.stock}</td>
                    <td className="p-4">
                      {p.isAvailable ? 'Available' : 'Hidden'}
                      {p.isBestSeller ? ' · Best Seller' : ''}
                      {p.isFeatured ? ' · Featured' : ''}
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openProductEditor(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-1.5 border border-[#D8CFC2] hover:border-[#191919]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteProdId === p.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(p.id)}
                            className="px-2.5 py-1 bg-[#8B3A3A] text-white text-[11px] uppercase"
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProdId(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="p-1.5 border border-[#D8CFC2] hover:border-[#8B3A3A] hover:text-[#8B3A3A]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* COLLECTIONS TAB */}
      {activeTab === 'collections' ? (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditingCollection(createEmptyCollection());
                setIsNewCollection(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#191919] text-white text-xs tracking-[0.14em] uppercase"
            >
              <Plus className="w-4 h-4" />
              Add Collection
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {collections.map((col) => (
              <div key={col.id} className="bg-white border border-[#E9E1D5] flex flex-col">
                <div className="aspect-[4/3] overflow-hidden bg-[#E9E1D5]/40">
                  <SafeImage
                    src={col.heroImage}
                    alt={col.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#5E5B55]">
                      Order #{col.sortOrder} · {col.isVisible ? 'Visible' : 'Hidden'}
                    </p>
                    <h3 className="font-serif text-xl text-[#191919] mt-1">{col.name}</h3>
                    <p className="text-xs text-[#5E5B55] mt-1 line-clamp-2">{col.description}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-[#E9E1D5]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCollection({ ...col });
                        setIsNewCollection(false);
                      }}
                      className="flex-1 py-2 border border-[#191919] text-xs uppercase tracking-[0.12em]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteCollection(col.id)}
                      aria-label={`Delete ${col.name}`}
                      className="p-2 border border-[#D8CFC2] hover:border-[#8B3A3A] hover:text-[#8B3A3A]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* ORDERS TAB */}
      {activeTab === 'orders' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order #, customer, phone, district..."
              className="w-full sm:w-80 px-3.5 py-2.5 bg-white border border-[#D8CFC2] text-sm"
            />
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-[#D8CFC2] text-xs uppercase tracking-[0.1em]"
            >
              <option value="All">All Statuses</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-[#E9E1D5] overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E9E1D5] text-[#5E5B55] uppercase tracking-[0.12em]">
                  <th className="p-4">Order #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Destination</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Total</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E1D5]/60">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-[#5E5B55]">
                      No orders match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#F8F6F0]/50">
                      <td className="p-4 font-mono font-medium">{ord.orderNumber}</td>
                      <td className="p-4">{ord.customerName}</td>
                      <td className="p-4">{ord.phone}</td>
                      <td className="p-4">
                        {ord.area}, {ord.district}
                      </td>
                      <td className="p-4">
                        {ord.paymentMethod.toUpperCase()} · {ord.paymentStatus}
                      </td>
                      <td className="p-4 font-medium">{ord.status}</td>
                      <td className="p-4 text-right font-medium">{formatBDT(ord.total, symbol)}</td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(ord);
                            setOrderStatusDraft(ord.status);
                            setPaymentStatusDraft(ord.paymentStatus);
                            setAdminNotesDraft(ord.adminNotes || '');
                          }}
                          className="px-3 py-1.5 border border-[#191919] text-[11px] uppercase tracking-[0.12em] hover:bg-[#191919] hover:text-white"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* STORE SETTINGS TAB */}
      {activeTab === 'settings' ? (
        <form onSubmit={handleSaveSettings} className="space-y-8 max-w-4xl">
          <section className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5]">
              Brand, Announcement &amp; Homepage Banner
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Brand Name
                </label>
                <input
                  type="text"
                  required
                  value={settingsDraft.brandName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, brandName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Tagline
                </label>
                <input
                  type="text"
                  value={settingsDraft.tagline}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Currency Code
                </label>
                <input
                  type="text"
                  value={settingsDraft.currencyCode}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, currencyCode: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Currency Symbol
                </label>
                <input
                  type="text"
                  value={settingsDraft.currencySymbol}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, currencySymbol: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <input
                id="annEnabled"
                type="checkbox"
                checked={settingsDraft.announcementEnabled}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, announcementEnabled: e.target.checked })
                }
                className="accent-[#191919]"
              />
              <label htmlFor="annEnabled" className="text-sm text-[#191919]">
                Display top announcement bar
              </label>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                Announcement Message
              </label>
              <input
                type="text"
                value={settingsDraft.announcementText}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, announcementText: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={settingsDraft.heroHeadline}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroHeadline: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Hero CTA Label
                </label>
                <input
                  type="text"
                  value={settingsDraft.heroCtaLabel}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroCtaLabel: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                Hero Subheadline
              </label>
              <textarea
                rows={2}
                value={settingsDraft.heroSubheadline}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, heroSubheadline: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                Homepage Hero Image (URL or Upload)
              </label>
              <div className="flex flex-wrap gap-3 items-center">
                <input
                  type="text"
                  value={settingsDraft.heroImage}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroImage: e.target.value })
                  }
                  className="flex-1 min-w-[240px] px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
                <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#191919] text-xs uppercase tracking-[0.12em] cursor-pointer hover:bg-[#F8F6F0]">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Hero
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const dataUrl = await compressImageFileToDataUrl(file, 1400);
                        setSettingsDraft({ ...settingsDraft, heroImage: dataUrl });
                        showToast('Hero image ready. Click Save All Store Settings to publish.');
                      } catch {
                        showToast('Could not process hero image.');
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5]">
              Contact &amp; Social Channels
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Support Email
                </label>
                <input
                  type="email"
                  value={settingsDraft.supportEmail}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                  }
                  placeholder="care@celestabd.com"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Support Phone
                </label>
                <input
                  type="tel"
                  value={settingsDraft.supportPhone}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })
                  }
                  placeholder="+880 1..."
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  WhatsApp Number (with country code)
                </label>
                <input
                  type="tel"
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  placeholder="8801XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Business Address
                </label>
                <input
                  type="text"
                  value={settingsDraft.businessAddress}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, businessAddress: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Instagram URL
                </label>
                <input
                  type="url"
                  value={settingsDraft.instagramUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, instagramUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Facebook URL
                </label>
                <input
                  type="url"
                  value={settingsDraft.facebookUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, facebookUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5]">
              Delivery Charges &amp; Payment Methods
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 tabular-nums">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Inside Dhaka ({symbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.insideDhakaCharge}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      insideDhakaCharge: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Outside Dhaka ({symbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.outsideDhakaCharge}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      outsideDhakaCharge: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  Free Shipping Threshold ({symbol})
                </label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.freeShippingThreshold}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      freeShippingThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={settingsDraft.codEnabled}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, codEnabled: e.target.checked })
                  }
                  className="accent-[#191919]"
                />
                Enable Cash on Delivery (COD)
              </label>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={settingsDraft.bankTransferEnabled}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, bankTransferEnabled: e.target.checked })
                  }
                  className="accent-[#191919]"
                />
                Enable Bank Transfer (only active when verified Bank Name &amp; Account Number are
                filled below)
              </label>
            </div>

            {settingsDraft.bankTransferEnabled ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E9E1D5]">
                <input
                  type="text"
                  placeholder="Bank Name"
                  value={settingsDraft.bankName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, bankName: e.target.value })}
                  className="px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
                <input
                  type="text"
                  placeholder="Account Holder Name"
                  value={settingsDraft.bankAccountName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, bankAccountName: e.target.value })
                  }
                  className="px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
                <input
                  type="text"
                  placeholder="Account Number"
                  value={settingsDraft.bankAccountNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, bankAccountNumber: e.target.value })
                  }
                  className="px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
                <input
                  type="text"
                  placeholder="Branch & Routing Number"
                  value={settingsDraft.bankBranch}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, bankBranch: e.target.value })
                  }
                  className="px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
            ) : null}
          </section>

          <section className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E1D5]">
              <h2 className="font-serif text-2xl text-[#191919]">Policies &amp; SEO Sitemap</h2>
              <button
                type="button"
                onClick={handleDownloadSitemap}
                className="inline-flex items-center gap-2 px-4 py-2 border border-[#191919] text-xs uppercase tracking-[0.12em]"
              >
                <Download className="w-3.5 h-3.5" />
                Export Sitemap.xml
              </button>
            </div>
            {(
              [
                ['shippingPolicy', 'Shipping Policy'],
                ['returnPolicy', 'Return & Exchange Policy'],
                ['privacyPolicy', 'Privacy Policy'],
                ['termsPolicy', 'Terms & Conditions'],
                ['faqContent', 'FAQ Content'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1.5">
                  {label}
                </label>
                <textarea
                  rows={4}
                  value={settingsDraft[field]}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, [field]: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
            ))}
          </section>

          <button
            type="submit"
            disabled={savingSettings}
            className="px-8 py-4 bg-[#191919] text-white text-xs tracking-[0.18em] uppercase hover:bg-[#333333] disabled:opacity-50"
          >
            {savingSettings ? 'Saving Settings...' : 'Save All Store Settings'}
          </button>
        </form>
      ) : null}

      {/* PRODUCT EDITOR MODAL */}
      {editingProduct ? (
        <div className="fixed inset-0 z-50 bg-[#191919]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E9E1D5] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E9E1D5] mb-6">
              <h2 className="font-serif text-2xl text-[#191919]">
                {isNewProduct ? 'Add New Product' : `Edit ${editingProduct.name}`}
              </h2>
              <button type="button" onClick={() => setEditingProduct(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        name: e.target.value,
                        slug: isNewProduct ? slugify(e.target.value) : editingProduct.slug,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={editingProduct.slug}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, slug: slugify(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Category *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    SKU
                  </label>
                  <input
                    type="text"
                    value={editingProduct.sku || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Price (BDT) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editingProduct.price || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Sale Price (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.salePrice ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        salePrice: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={editingProduct.subtitle || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, subtitle: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Sizes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={sizesInput}
                    onChange={(e) => setSizesInput(e.target.value)}
                    placeholder="XS, S, M, L, XL"
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Colors (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={colorsInput}
                    onChange={(e) => setColorsInput(e.target.value)}
                    placeholder="Warm Ivory, Charcoal"
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                  Fabric &amp; Care Instructions
                </label>
                <textarea
                  rows={2}
                  value={editingProduct.fabricAndCare || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, fabricAndCare: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>

              {/* Collections Assignment */}
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-2">
                  Assign to Collections
                </p>
                <div className="flex flex-wrap gap-4 text-sm">
                  {collections.map((col) => {
                    const checked = editingProduct.collections.includes(col.slug);
                    return (
                      <label key={col.id} className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...editingProduct.collections, col.slug]
                              : editingProduct.collections.filter((s) => s !== col.slug);
                            setEditingProduct({ ...editingProduct, collections: next });
                          }}
                          className="accent-[#191919]"
                        />
                        {col.name}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-6 text-sm pt-1">
                {(
                  [
                    ['isAvailable', 'Available for Sale'],
                    ['isFeatured', 'Featured'],
                    ['isNewArrival', 'New Arrival'],
                    ['isBestSeller', 'Best Seller'],
                  ] as const
                ).map(([flag, label]) => (
                  <label key={flag} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct[flag])}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, [flag]: e.target.checked })
                      }
                      className="accent-[#191919]"
                    />
                    {label}
                  </label>
                ))}
              </div>

              {/* Images Upload & Management */}
              <div className="border-t border-[#E9E1D5] pt-4 space-y-3">
                <p className="text-xs uppercase tracking-[0.12em] text-[#5E5B55]">
                  Product Images (Upload or Add URL)
                </p>
                <div className="flex flex-wrap gap-3 items-center">
                  <label className="inline-flex items-center gap-2 px-4 py-2 border border-[#191919] text-xs uppercase tracking-[0.12em] cursor-pointer hover:bg-[#F8F6F0]">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Images
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => void handleProductImageUpload(e)}
                      className="hidden"
                    />
                  </label>
                  <div className="flex flex-1 gap-2 min-w-[240px]">
                    <input
                      type="text"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="Or paste image URL..."
                      className="flex-1 px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newImageUrl.trim()) return;
                        setEditingProduct({
                          ...editingProduct,
                          images: [...editingProduct.images, newImageUrl.trim()].slice(0, 8),
                        });
                        setNewImageUrl('');
                      }}
                      className="px-4 py-2 bg-[#191919] text-white text-xs uppercase"
                    >
                      Add
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  {editingProduct.images.map((img, idx) => (
                    <div key={idx} className="relative w-20 h-24 border border-[#D8CFC2]">
                      <SafeImage src={img} alt="Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setEditingProduct({
                            ...editingProduct,
                            images: editingProduct.images.filter((_, i) => i !== idx),
                          })
                        }
                        aria-label="Remove image"
                        className="absolute -top-2 -right-2 w-5 h-5 bg-[#191919] text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E9E1D5]">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-6 py-2.5 border border-[#D8CFC2] text-xs uppercase tracking-[0.14em]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-7 py-2.5 bg-[#191919] text-white text-xs uppercase tracking-[0.14em] disabled:opacity-50"
                >
                  {savingProduct ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* COLLECTION EDITOR MODAL */}
      {editingCollection ? (
        <div className="fixed inset-0 z-50 bg-[#191919]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E9E1D5] max-w-lg w-full p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E9E1D5] mb-5">
              <h2 className="font-serif text-2xl">
                {isNewCollection ? 'New Collection' : 'Edit Collection'}
              </h2>
              <button type="button" onClick={() => setEditingCollection(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCollection} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                  Collection Name *
                </label>
                <input
                  type="text"
                  required
                  value={editingCollection.name}
                  onChange={(e) =>
                    setEditingCollection({
                      ...editingCollection,
                      name: e.target.value,
                      slug: isNewCollection ? slugify(e.target.value) : editingCollection.slug,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                  Slug
                </label>
                <input
                  type="text"
                  value={editingCollection.slug}
                  onChange={(e) =>
                    setEditingCollection({
                      ...editingCollection,
                      slug: slugify(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingCollection.description}
                  onChange={(e) =>
                    setEditingCollection({ ...editingCollection, description: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingCollection.sortOrder}
                    onChange={(e) =>
                      setEditingCollection({
                        ...editingCollection,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={editingCollection.isVisible}
                      onChange={(e) =>
                        setEditingCollection({
                          ...editingCollection,
                          isVisible: e.target.checked,
                        })
                      }
                      className="accent-[#191919]"
                    />
                    Visible on Storefront
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-[#E9E1D5]">
                <button
                  type="button"
                  onClick={() => setEditingCollection(null)}
                  className="px-5 py-2 border border-[#D8CFC2] text-xs uppercase"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCollection}
                  className="px-6 py-2 bg-[#191919] text-white text-xs uppercase"
                >
                  {savingCollection ? 'Saving...' : 'Save Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* ORDER INSPECTION MODAL */}
      {selectedOrder ? (
        <div className="fixed inset-0 z-50 bg-[#191919]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E9E1D5] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E9E1D5]">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#5E5B55]">Order Details</p>
                <h2 className="font-mono text-xl text-[#191919]">{selectedOrder.orderNumber}</h2>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">Customer</p>
                <p className="font-medium">{selectedOrder.customerName}</p>
                <p className="tabular-nums">{selectedOrder.phone}</p>
                {selectedOrder.email ? <p className="text-xs">{selectedOrder.email}</p> : null}
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                  Delivery Address
                </p>
                <p>
                  {selectedOrder.address}, {selectedOrder.area}, {selectedOrder.district}
                </p>
                {selectedOrder.deliveryInstructions ? (
                  <p className="text-xs text-[#5E5B55] mt-1">
                    Note: {selectedOrder.deliveryInstructions}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="border-t border-[#E9E1D5] pt-4 space-y-2 text-sm">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.name} ({item.size}, {item.color}) × {item.quantity}
                  </span>
                  <span className="tabular-nums font-medium">
                    {formatBDT(item.lineTotal, symbol)}
                  </span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#E9E1D5] flex justify-between font-medium tabular-nums">
                <span>Total (incl. {formatBDT(selectedOrder.deliveryCharge, symbol)} delivery)</span>
                <span>{formatBDT(selectedOrder.total, symbol)}</span>
              </div>
            </div>

            <form onSubmit={handleSaveOrderUpdate} className="space-y-4 border-t border-[#E9E1D5] pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Order Status
                  </label>
                  <select
                    value={orderStatusDraft}
                    onChange={(e) => setOrderStatusDraft(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                    Payment Status
                  </label>
                  <select
                    value={paymentStatusDraft}
                    onChange={(e) => setPaymentStatusDraft(e.target.value as PaymentStatus)}
                    className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                  >
                    {PAYMENT_STATUSES.map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] text-[#5E5B55] mb-1">
                  Internal Admin Notes
                </label>
                <textarea
                  rows={2}
                  value={adminNotesDraft}
                  onChange={(e) => setAdminNotesDraft(e.target.value)}
                  placeholder="Courier tracking ID, dispatch notes..."
                  className="w-full px-3 py-2 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-5 py-2 border border-[#D8CFC2] text-xs uppercase"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingOrder}
                  className="px-6 py-2 bg-[#191919] text-white text-xs uppercase"
                >
                  {savingOrder ? 'Updating...' : 'Save Order Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};

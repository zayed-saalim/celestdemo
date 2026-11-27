import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, Ruler, X, ZoomIn } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/storeService';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { products, storeSettings, wishlistIds, toggleWishlist, addToCart } = useStore();

  const product = useMemo(() => products.find((p) => p.slug === slug), [products, slug]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    if (product) {
      setActiveImageIdx(0);
      setSelectedSize(product.sizes[0] || 'Free Size');
      setSelectedColor(product.colors[0] || 'Default');
      setQuantity(1);
    }
  }, [product]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && (p.category === product.category || p.isFeatured))
      .slice(0, 3);
  }, [products, product]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <SeoHead
          title="Piece Not Found | CELESTA BD"
          description="The requested garment could not be found."
          noIndex
        />
        <h1 className="font-serif text-4xl mb-4">Piece Not Found</h1>
        <p className="text-sm text-[#5E5B55] mb-8">
          This ensemble may have sold out or moved to a seasonal archive.
        </p>
        <Link
          to="/shop"
          className="px-7 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const symbol = storeSettings.currencySymbol || '৳';
  const hasSale = Boolean(
    product.salePrice && product.salePrice > 0 && product.salePrice < product.price
  );
  const effectivePrice = hasSale ? (product.salePrice as number) : product.price;
  const inStock = product.isAvailable && product.stock > 0;
  const isSaved = wishlistIds.includes(product.id);
  const activeImage = product.images[activeImageIdx] || product.images[0] || '';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const productSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: product.images.map((img) =>
        img.startsWith('http') || img.startsWith('data:') ? img : `${origin}${img}`
      ),
      sku: product.sku || product.id,
      brand: {
        '@type': 'Brand',
        name: storeSettings.brandName || 'CELESTA BD',
      },
      offers: {
        '@type': 'Offer',
        url: `${origin}/product/${product.slug}`,
        priceCurrency: storeSettings.currencyCode || 'BDT',
        price: effectivePrice,
        availability: inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Shop', item: `${origin}/shop` },
        {
          '@type': 'ListItem',
          position: 3,
          name: product.name,
          item: `${origin}/product/${product.slug}`,
        },
      ],
    },
  ];

  const handleBuyNow = () => {
    if (!inStock) return;
    addToCart(product, selectedSize, selectedColor, quantity, false);
    navigate('/checkout');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-10 lg:py-16">
      <SeoHead
        title={`${product.name} | CELESTA BD`}
        description={product.description.slice(0, 155)}
        path={`/product/${product.slug}`}
        image={activeImage}
        type="product"
        structuredData={productSchemas}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#5E5B55] mb-8 flex flex-wrap gap-2">
        <Link to="/" className="hover:text-[#191919]">
          Home
        </Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#191919]">
          Shop
        </Link>
        <span>/</span>
        <span className="text-[#191919]">{product.name}</span>
      </nav>

      {/* Main Split Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[3/4] bg-[#E9E1D5]/40 overflow-hidden group">
            <SafeImage
              src={activeImage}
              alt={`${product.name} view ${activeImageIdx + 1}`}
              className="w-full h-full object-cover cursor-zoom-in"
              onClick={() => setZoomOpen(true)}
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 px-3 py-2 bg-white/90 text-[#191919] text-xs tracking-[0.12em] uppercase inline-flex items-center gap-1.5 hover:bg-white transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              Zoom
            </button>
          </div>

          {product.images.length > 1 ? (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[3/4] overflow-hidden border transition-colors ${
                    idx === activeImageIdx
                      ? 'border-[#191919]'
                      : 'border-[#E9E1D5] opacity-70 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs tracking-[0.16em] uppercase text-[#5E5B55] mb-2">
              <span>{product.category}</span>
              <span className={inStock ? 'text-[#5E5B55]' : 'text-[#8B3A3A]'}>
                {inStock
                  ? product.stock <= 5
                    ? `Limited · ${product.stock} Left`
                    : 'In Stock'
                  : 'Sold Out'}
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#191919] leading-tight">
              {product.name}
            </h1>
            {product.subtitle ? (
              <p className="text-xs text-[#5E5B55] mt-1.5">{product.subtitle}</p>
            ) : null}

            <div className="flex items-baseline gap-3 mt-4 tabular-nums">
              <span className="text-2xl font-medium text-[#191919]">
                {formatBDT(effectivePrice, symbol)}
              </span>
              {hasSale ? (
                <span className="text-sm text-[#777777] line-through">
                  {formatBDT(product.price, symbol)}
                </span>
              ) : null}
            </div>
          </div>

          <p className="text-sm text-[#5E5B55] leading-relaxed border-t border-[#E9E1D5] pt-5">
            {product.description}
          </p>

          {/* Color Selector */}
          <div>
            <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55] mb-2.5">
              Color: <span className="text-[#191919] font-medium">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`px-4 py-2 text-xs border transition-colors ${
                    selectedColor === color
                      ? 'border-[#191919] bg-[#191919] text-white'
                      : 'border-[#D8CFC2] bg-[#F8F6F0] text-[#191919] hover:border-[#191919]'
                  }`}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector + Guide */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55]">
                Size: <span className="text-[#191919] font-medium">{selectedSize}</span>
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-[#5E5B55] hover:text-[#191919] underline underline-offset-4"
              >
                <Ruler className="w-3.5 h-3.5" />
                Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[48px] px-3.5 py-2 text-xs border transition-colors ${
                    selectedSize === size
                      ? 'border-[#191919] bg-[#191919] text-white'
                      : 'border-[#D8CFC2] bg-[#F8F6F0] text-[#191919] hover:border-[#191919]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <div className="inline-flex items-center border border-[#D8CFC2] bg-[#F8F6F0]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-[#191919] hover:bg-[#E9E1D5]/50"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-4 text-sm tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 text-[#191919] hover:bg-[#E9E1D5]/50"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className="p-3 border border-[#D8CFC2] text-[#191919] hover:border-[#191919] transition-colors"
              >
                <Heart
                  className="w-4 h-4"
                  fill={isSaved ? '#C6A66B' : 'none'}
                  color={isSaved ? '#C6A66B' : 'currentColor'}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!inStock}
                onClick={() => addToCart(product, selectedSize, selectedColor, quantity, true)}
                className="py-3.5 border border-[#191919] text-[#191919] text-xs tracking-[0.16em] uppercase hover:bg-[#F8F6F0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {inStock ? 'Add to Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                disabled={!inStock}
                onClick={handleBuyNow}
                className="py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
            </div>
          </div>

          {/* Care & Delivery Details */}
          <div className="border-t border-[#E9E1D5] pt-5 space-y-4 text-xs text-[#5E5B55] leading-relaxed">
            {product.fabricAndCare ? (
              <div>
                <h2 className="uppercase tracking-[0.14em] text-[#191919] mb-1">
                  Fabric &amp; Care
                </h2>
                <p>{product.fabricAndCare}</p>
              </div>
            ) : null}
            <div>
              <h2 className="uppercase tracking-[0.14em] text-[#191919] mb-1">
                Bangladesh Delivery
              </h2>
              <p>
                Inside Dhaka {formatBDT(storeSettings.insideDhakaCharge, symbol)} · Outside Dhaka{' '}
                {formatBDT(storeSettings.outsideDhakaCharge, symbol)}. Complimentary shipping on
                orders over {formatBDT(storeSettings.freeShippingThreshold, symbol)}. Cash on
                Delivery available.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 ? (
        <section className="mt-20 pt-14 border-t border-[#E9E1D5]">
          <h2 className="font-serif text-3xl text-[#191919] mb-8">Complementary Pieces</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Zoom Modal */}
      {zoomOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#191919]/85 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom preview"
            className="absolute top-6 right-6 p-2 bg-white text-[#191919]"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="max-h-[90vh] max-w-[92vw] object-contain"
          />
        </div>
      ) : null}

      {/* Size Guide Modal */}
      {sizeGuideOpen ? (
        <div className="fixed inset-0 z-50 bg-[#191919]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E9E1D5] max-w-lg w-full p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#E9E1D5] mb-5">
              <h2 className="font-serif text-2xl text-[#191919]">Garment Size Guide (Inches)</h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[#E9E1D5] text-[#5E5B55] uppercase tracking-[0.12em]">
                    <th className="py-2.5 pr-4">Size</th>
                    <th className="py-2.5 pr-4">Bust</th>
                    <th className="py-2.5 pr-4">Waist</th>
                    <th className="py-2.5 pr-4">Hip</th>
                    <th className="py-2.5">Kameez Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E1D5]/60">
                  {[
                    ['XS', '34"', '28"', '37"', '42"'],
                    ['S', '36"', '30"', '39"', '43"'],
                    ['M', '38"', '32"', '41"', '44"'],
                    ['L', '40"', '34"', '43"', '44"'],
                    ['XL', '42"', '36"', '45"', '45"'],
                  ].map((row) => (
                    <tr key={row[0]}>
                      <td className="py-2.5 pr-4 font-medium">{row[0]}</td>
                      <td className="py-2.5 pr-4">{row[1]}</td>
                      <td className="py-2.5 pr-4">{row[2]}</td>
                      <td className="py-2.5 pr-4">{row[3]}</td>
                      <td className="py-2.5">{row[4]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-[#5E5B55] mt-5 leading-relaxed">
              Measurements reflect finished garment dimensions with ease for graceful drape. For
              sarees, standard 5.5-meter drape with 0.9-meter unstitched blouse fabric applies.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
};

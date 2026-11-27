import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { IMAGES } from '../data/defaults';
import { subscribeNewsletter } from '../lib/storeService';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export const HomePage: React.FC = () => {
  const { products, collections, storeSettings, isUsingDemoCatalog, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const visibleCollections = useMemo(
    () => collections.filter((c) => c.isVisible).slice(0, 4),
    [collections]
  );

  const newArrivals = useMemo(() => {
    const tagged = products.filter((p) => p.isNewArrival);
    return (tagged.length > 0 ? tagged : products).slice(0, 3);
  }, [products]);

  const bestSellers = useMemo(() => {
    const tagged = products.filter((p) => p.isBestSeller);
    return (tagged.length > 0 ? tagged : products).slice(0, 3);
  }, [products]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmittingNews(true);
    try {
      await subscribeNewsletter(email.trim());
      setSubscribed(true);
      setEmail('');
      showToast('Thank you for joining the CELESTA private list.');
    } catch {
      showToast('Please enter a valid email address.');
    } finally {
      setSubmittingNews(false);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const homeSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: storeSettings.brandName || 'CELESTA BD',
      url: origin || '/',
      description:
        "CELESTA BD is a luxury women's fashion house in Bangladesh offering timeless traditional wear, Pakistani luxury ensembles, and curated collections.",
      ...(storeSettings.supportEmail ? { email: storeSettings.supportEmail } : {}),
      ...(storeSettings.supportPhone ? { telephone: storeSettings.supportPhone } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: storeSettings.brandName || 'CELESTA BD',
      url: origin || '/',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/shop?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'OnlineStore',
      name: storeSettings.brandName || 'CELESTA BD',
      url: origin || '/',
      priceRange: '৳৳',
      areaServed: 'BD',
      currenciesAccepted: storeSettings.currencyCode || 'BDT',
    },
  ];

  return (
    <div>
      <SeoHead
        title={`${storeSettings.brandName || 'CELESTA BD'} – ${
          storeSettings.tagline || 'Elegance Beyond Time'
        }`}
        description="Discover CELESTA BD, a luxury women's fashion house in Bangladesh featuring handwoven traditional wear, Pakistani luxury collections, and contemporary silhouettes."
        path="/"
        image={storeSettings.heroImage || IMAGES.heroEditorial}
        structuredData={homeSchemas}
      />

      {/* 1. Editorial Hero Section */}
      <section className="relative w-full min-h-[76vh] lg:min-h-[84vh] flex items-end overflow-hidden bg-[#191919]">
        <SafeImage
          src={storeSettings.heroImage || IMAGES.heroEditorial}
          alt="CELESTA BD — Elegance Beyond Time campaign"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#191919]/80 via-[#191919]/30 to-transparent"
        />
        <div className="relative z-10 max-w-[1440px] mx-auto w-full px-6 sm:px-8 lg:px-12 py-14 sm:py-20 lg:py-24">
          <div className="max-w-2xl text-[#F8F6F0]">
            <p className="text-xs tracking-[0.24em] uppercase text-[#E9E1D5] mb-4">
              {storeSettings.brandName || 'CELESTA BD'} · Dhaka
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] tracking-tight text-balance mb-5">
              {storeSettings.heroHeadline || 'Elegance Beyond Time'}
            </h1>
            <p className="text-sm sm:text-base text-[#E9E1D5] leading-relaxed max-w-xl mb-8">
              {storeSettings.heroSubheadline ||
                'Refined South Asian silhouettes crafted in fine handloom silks, sheer organza, and contemporary heirloom embroidery.'}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-3 px-8 py-3.5 bg-[#F8F6F0] text-[#191919] text-xs tracking-[0.18em] uppercase hover:bg-[#C6A66B] hover:text-white transition-colors duration-200 whitespace-nowrap"
              >
                <span>{storeSettings.heroCtaLabel || 'Shop Collection'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/collections/pakistani-collection"
                className="inline-flex items-center gap-2 px-6 py-3.5 border border-[#F8F6F0]/60 text-[#F8F6F0] text-xs tracking-[0.18em] uppercase hover:border-white hover:bg-white/10 transition-colors duration-200 whitespace-nowrap"
              >
                Pakistani Edit
              </Link>
            </div>
          </div>
        </div>
      </section>

      {isUsingDemoCatalog ? (
        <div className="bg-[#E9E1D5]/70 border-b border-[#D8CFC2] px-6 py-2.5 text-center text-xs text-[#5E5B55]">
          Showing curated sample preview pieces. Administrators can initialize or replace the live
          catalog in the{' '}
          <Link to="/admin" className="underline text-[#191919] hover:text-[#9E7B3B]">
            Admin Dashboard
          </Link>
          .
        </div>
      ) : null}

      {/* 2. Featured Collections */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-5 border-b border-[#E9E1D5]">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
              Curated Edits
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#191919]">
              Featured Collections
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-xs tracking-[0.16em] uppercase text-[#191919] hover:text-[#9E7B3B] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <span>View Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {visibleCollections.map((col) => (
            <Link
              key={col.id}
              to={`/collections/${col.slug}`}
              className="group block bg-white border border-[#E9E1D5]"
            >
              <div className="aspect-[3/4] overflow-hidden bg-[#E9E1D5]/40">
                <SafeImage
                  src={col.heroImage}
                  alt={col.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5">
                <h3 className="font-serif text-xl text-[#191919] group-hover:text-[#9E7B3B] transition-colors">
                  {col.name}
                </h3>
                <p className="text-xs text-[#5E5B55] mt-1.5 line-clamp-2 leading-relaxed">
                  {col.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. New Arrivals */}
      <section className="bg-white border-y border-[#E9E1D5]">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-5 border-b border-[#E9E1D5]">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
                Seasonal Release
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#191919]">New Arrivals</h2>
            </div>
            <Link
              to="/collections/new-arrivals"
              className="text-xs tracking-[0.16em] uppercase text-[#191919] hover:text-[#9E7B3B] inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Shop New Arrivals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Editorial Brand Statement */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-20 lg:py-28 text-center">
        <div className="max-w-3xl mx-auto">
          <p className="text-xs tracking-[0.24em] uppercase text-[#9E7B3B] mb-4">
            House Philosophy
          </p>
          <blockquote className="font-serif text-3xl sm:text-5xl text-[#191919] leading-[1.18] italic text-balance">
            &ldquo;Elegance Beyond Time.&rdquo;
          </blockquote>
          <p className="text-sm sm:text-base text-[#5E5B55] leading-relaxed mt-6 max-w-2xl mx-auto">
            Every CELESTA silhouette honors the quiet richness of South Asian textile craft—uniting
            breathable handloom weaves, meticulous threadwork, and composed modern tailoring made
            to endure beyond a single season.
          </p>
        </div>
      </section>

      {/* 5. Featured Pakistani & Traditional Fashion Spotlight */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 pb-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <Link
            to="/collections/traditional-wear"
            className="group relative aspect-[4/5] lg:aspect-auto lg:min-h-[560px] overflow-hidden bg-[#191919] flex items-end"
          >
            <SafeImage
              src={IMAGES.traditionalWear}
              alt="CELESTA Traditional Wear Collection"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#191919]/80 via-[#191919]/20 to-transparent" />
            <div className="relative z-10 p-8 sm:p-10 text-[#F8F6F0]">
              <p className="text-xs tracking-[0.2em] uppercase text-[#E9E1D5] mb-2">
                Heritage Weaves
              </p>
              <h3 className="font-serif text-3xl sm:text-4xl mb-3">Traditional Wear</h3>
              <span className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase border-b border-[#C6A66B] pb-1">
                Discover Collection <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          <Link
            to="/collections/pakistani-collection"
            className="group relative aspect-[4/5] lg:aspect-auto lg:min-h-[560px] overflow-hidden bg-[#191919] flex items-end"
          >
            <SafeImage
              src={IMAGES.pakistaniLuxe}
              alt="CELESTA Pakistani Luxury Collection"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#191919]/80 via-[#191919]/20 to-transparent" />
            <div className="relative z-10 p-8 sm:p-10 text-[#F8F6F0]">
              <p className="text-xs tracking-[0.2em] uppercase text-[#E9E1D5] mb-2">
                Embroidered Couture
              </p>
              <h3 className="font-serif text-3xl sm:text-4xl mb-3">Pakistani Collection</h3>
              <span className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase border-b border-[#C6A66B] pb-1">
                Discover Collection <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* 6. Best Sellers */}
      <section className="bg-white border-y border-[#E9E1D5]">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-5 border-b border-[#E9E1D5]">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
                Most Coveted
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#191919]">Best Sellers</h2>
            </div>
            <Link
              to="/collections/best-sellers"
              className="text-xs tracking-[0.16em] uppercase text-[#191919] hover:text-[#9E7B3B] inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Shop Best Sellers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Brand Story & Craftsmanship */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
          <div className="lg:col-span-6 overflow-hidden bg-[#E9E1D5]/40">
            <SafeImage
              src={IMAGES.atelierCraft}
              alt="Handloom silk and champagne gold zari threadwork at CELESTA"
              loading="lazy"
              className="w-full h-full object-cover min-h-[340px]"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center py-4">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9E7B3B] mb-3">
              The Brand Story
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#191919] mb-5 text-balance">
              Crafted with Feminine Restraint &amp; Heritage Grace
            </h2>
            <p className="text-sm sm:text-base text-[#5E5B55] leading-relaxed mb-4">
              Born as an online-first women&apos;s fashion house in Bangladesh, CELESTA brings
              together heirloom textile traditions and serene contemporary form. Each collection is
              curated around tactile silks, breathable muslins, and balanced neutral palettes.
            </p>
            <p className="text-sm sm:text-base text-[#5E5B55] leading-relaxed mb-8">
              From intimate family celebrations to milestone evening occasions, our garments are
              thoughtfully finished to move effortlessly with you.
            </p>
            <div>
              <Link
                to="/about"
                className="inline-flex items-center gap-3 px-7 py-3.5 border border-[#191919] text-[#191919] text-xs tracking-[0.16em] uppercase hover:bg-[#191919] hover:text-white transition-colors"
              >
                Read Our Story
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Lookbook Gallery & Social */}
      <section className="bg-[#E9E1D5]/45 border-t border-[#E9E1D5]">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
                Lookbook Journal
              </p>
              <h2 className="font-serif text-3xl text-[#191919]">CELESTA in Frame</h2>
            </div>
            <div className="flex items-center gap-6 text-xs tracking-[0.14em] uppercase">
              {storeSettings.instagramUrl ? (
                <a
                  href={storeSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#191919] border-b border-[#C6A66B] pb-0.5 hover:text-[#9E7B3B]"
                >
                  Instagram
                </a>
              ) : null}
              {storeSettings.facebookUrl ? (
                <a
                  href={storeSettings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#191919] border-b border-[#C6A66B] pb-0.5 hover:text-[#9E7B3B]"
                >
                  Facebook
                </a>
              ) : null}
              <Link
                to="/shop"
                className="text-[#5E5B55] hover:text-[#191919]"
              >
                Shop Lookbook
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { src: IMAGES.jamdaniIvory, alt: 'Ivory Jamdani Lookbook' },
              { src: IMAGES.midnightVelvet, alt: 'Midnight Velvet Lookbook' },
              { src: IMAGES.roseOrganza, alt: 'Sandstone Organza Lookbook' },
              { src: IMAGES.traditionalWear, alt: 'Charcoal Silk Lookbook' },
            ].map((item, idx) => (
              <Link
                key={idx}
                to="/shop"
                className="aspect-[3/4] overflow-hidden bg-white group"
              >
                <SafeImage
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Newsletter */}
      <section className="bg-white border-t border-[#E9E1D5]">
        <div className="max-w-2xl mx-auto px-6 py-16 lg:py-20 text-center">
          <p className="text-xs tracking-[0.2em] uppercase text-[#9E7B3B] mb-2">
            Private Invitation
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#191919] mb-3">
            Receive Seasonal Releases
          </h2>
          <p className="text-sm text-[#5E5B55] mb-8">
            Be the first to preview upcoming Jamdani weaves, Pakistani luxury edits, and private
            capsule launches.
          </p>

          {subscribed ? (
            <p className="text-sm text-[#191919] border border-[#C6A66B] bg-[#F8F6F0] px-6 py-4">
              You are subscribed to CELESTA BD seasonal dispatches.
            </p>
          ) : (
            <form
              onSubmit={handleNewsletterSubmit}
              className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address for newsletter"
                className="flex-1 px-4 py-3 bg-[#F8F6F0] border border-[#D8CFC2] text-sm text-[#191919] placeholder:text-[#777777] focus:outline-none focus:border-[#191919]"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="px-7 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {submittingNews ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};

import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export const CollectionPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { collections, products } = useStore();

  const currentCollection = useMemo(
    () => collections.find((c) => c.slug === slug),
    [collections, slug]
  );

  const matchingProducts = useMemo(() => {
    if (!slug) return products;
    return products.filter((p) => {
      if (p.collections.includes(slug)) return true;
      if (slug === 'new-arrivals' && p.isNewArrival) return true;
      if (slug === 'best-sellers' && p.isBestSeller) return true;
      if (slug === 'traditional-wear' && p.category.toLowerCase().includes('traditional')) return true;
      if (slug === 'pakistani-collection' && p.category.toLowerCase().includes('pakistani'))
        return true;
      return false;
    });
  }, [products, slug]);

  const title = currentCollection?.name || (slug ? slug.replace(/-/g, ' ') : 'Collection');
  const description =
    currentCollection?.description ||
    `Explore the ${title} edit at CELESTA BD — luxury women's fashion in Bangladesh.`;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const collectionSchemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${title} | CELESTA BD`,
      description,
      url: `${origin}/collections/${slug || ''}`,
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
          name: title,
          item: `${origin}/collections/${slug || ''}`,
        },
      ],
    },
  ];

  return (
    <div>
      <SeoHead
        title={`${title} | CELESTA BD`}
        description={description}
        path={`/collections/${slug || ''}`}
        image={currentCollection?.heroImage}
        structuredData={collectionSchemas}
      />

      {/* Editorial Collection Header */}
      <section className="bg-white border-b border-[#E9E1D5]">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <nav aria-label="Breadcrumb" className="text-xs text-[#5E5B55] mb-4 flex gap-2">
              <Link to="/" className="hover:text-[#191919]">
                Home
              </Link>
              <span>/</span>
              <Link to="/shop" className="hover:text-[#191919]">
                Shop
              </Link>
              <span>/</span>
              <span className="text-[#191919] capitalize">{title}</span>
            </nav>
            <h1 className="font-serif text-4xl sm:text-5xl text-[#191919] capitalize mb-4">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-[#5E5B55] leading-relaxed max-w-2xl">
              {description}
            </p>
            <p className="text-xs tracking-[0.16em] uppercase text-[#9E7B3B] mt-6 tabular-nums">
              {matchingProducts.length} Curated Piece(s)
            </p>
          </div>
          {currentCollection?.heroImage ? (
            <div className="lg:col-span-5 aspect-[4/3] bg-[#E9E1D5]/40 overflow-hidden">
              <SafeImage
                src={currentCollection.heroImage}
                alt={title}
                className="w-full h-full object-cover"
              />
            </div>
          ) : null}
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-16">
        {matchingProducts.length === 0 ? (
          <div className="bg-white border border-[#E9E1D5] p-12 text-center">
            <h2 className="font-serif text-2xl text-[#191919] mb-2">
              This collection is being curated
            </h2>
            <p className="text-sm text-[#5E5B55] mb-6">
              Explore our complete storefront catalog while new pieces are prepared.
            </p>
            <Link
              to="/shop"
              className="inline-block px-7 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
            >
              View All Ensembles
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {matchingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

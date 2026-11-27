import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';

export const WishlistPage: React.FC = () => {
  const { products, wishlistIds } = useStore();

  const savedProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-16">
      <SeoHead
        title="Wishlist | CELESTA BD"
        description="View your saved pieces at CELESTA BD."
        path="/wishlist"
        noIndex
      />

      <div className="pb-6 border-b border-[#E9E1D5] mb-10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">Saved Archive</p>
        <h1 className="font-serif text-4xl text-[#191919]">Wishlist</h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white border border-[#E9E1D5] p-12 text-center max-w-xl mx-auto">
          <h2 className="font-serif text-2xl text-[#191919] mb-2">No saved pieces yet</h2>
          <p className="text-sm text-[#5E5B55] mb-6">
            Tap the heart icon on any ensemble to curate your personal wishlist.
          </p>
          <Link
            to="/shop"
            className="inline-block px-7 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
          >
            Explore Shop
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/storeService';
import { SafeImage } from './SafeImage';

export const SearchOverlay: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, products, storeSettings } = useStore();
  const [queryText, setQueryText] = useState('');
  const navigate = useNavigate();

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, queryText]);

  if (!isSearchOpen) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(queryText.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#191919]/45 flex items-start justify-center pt-16 sm:pt-24 px-4">
      <div className="w-full max-w-3xl bg-[#F8F6F0] border border-[#E9E1D5] shadow-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <span className="text-xs tracking-[0.18em] uppercase text-[#5E5B55]">
            Search Collection
          </span>
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 text-[#5E5B55] hover:text-[#191919]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative flex items-center border-b border-[#191919] pb-3">
          <Search className="w-5 h-5 text-[#5E5B55] mr-3 shrink-0" strokeWidth={1.5} />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search by ensemble, fabric, or category..."
            className="w-full bg-transparent text-base sm:text-lg text-[#191919] placeholder:text-[#777777] focus:outline-none"
          />
          <button
            type="submit"
            className="ml-3 px-4 py-1.5 bg-[#191919] text-white text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>

        <div className="mt-6">
          <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55] mb-4">
            {queryText.trim() ? `Matching Pieces (${results.length})` : 'Curated Highlights'}
          </p>
          {results.length === 0 ? (
            <p className="text-sm text-[#5E5B55] py-6">
              No pieces matched &ldquo;{queryText}&rdquo;. Try searching for Jamdani, Silk, or Pakistani.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {results.map((product) => {
                const effectivePrice =
                  product.salePrice && product.salePrice > 0 ? product.salePrice : product.price;
                return (
                  <Link
                    key={product.id}
                    to={`/product/${product.slug}`}
                    onClick={() => setIsSearchOpen(false)}
                    className="flex items-center gap-4 p-2 bg-white border border-[#E9E1D5]/70 hover:border-[#C6A66B] transition-colors"
                  >
                    <SafeImage
                      src={product.images[0]}
                      alt={product.name}
                      className="w-16 h-20 object-cover shrink-0 bg-[#E9E1D5]/40"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#5E5B55]">
                        {product.category}
                      </p>
                      <p className="font-serif text-base text-[#191919] truncate">{product.name}</p>
                      <p className="text-xs font-medium text-[#191919] tabular-nums mt-0.5">
                        {formatBDT(effectivePrice, storeSettings.currencySymbol)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

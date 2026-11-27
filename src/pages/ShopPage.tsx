import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';

type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'popular';

export const ShopPage: React.FC = () => {
  const { products, storeSettings } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchText, setSearchText] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSize, setSelectedSize] = useState<string>('All');
  const [selectedColor, setSelectedColor] = useState<string>('All');
  const [priceRange, setPriceRange] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchText(searchParams.get('q') || '');
  }, [searchParams]);

  const categories = useMemo(() => {
    const set = new Set<string>(['Traditional Wear', 'Pakistani Collection', "Premium Women's Clothing"]);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['All', ...Array.from(set)];
  }, [products]);

  const sizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.sizes.forEach((s) => set.add(s)));
    return ['All', ...Array.from(set)];
  }, [products]);

  const colors = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.colors.forEach((c) => set.add(c)));
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = products.filter((p) => {
      if (q) {
        const matchesQuery =
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedSize !== 'All' && !p.sizes.includes(selectedSize)) return false;
      if (selectedColor !== 'All' && !p.colors.includes(selectedColor)) return false;

      const effectivePrice = p.salePrice && p.salePrice > 0 ? p.salePrice : p.price;
      if (priceRange === 'under-15000' && effectivePrice >= 15000) return false;
      if (priceRange === '15000-20000' && (effectivePrice < 15000 || effectivePrice > 20000))
        return false;
      if (priceRange === 'above-20000' && effectivePrice <= 20000) return false;

      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePrice && a.salePrice > 0 ? a.salePrice : a.price;
      const priceB = b.salePrice && b.salePrice > 0 ? b.salePrice : b.price;
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'popular') return (b.popularity || 0) - (a.popularity || 0);
      return 0;
    });
  }, [products, searchText, selectedCategory, selectedSize, selectedColor, priceRange, sortBy]);

  const clearAllFilters = () => {
    setSearchText('');
    setSelectedCategory('All');
    setSelectedSize('All');
    setSelectedColor('All');
    setPriceRange('All');
    setSortBy('newest');
    if (searchParams.has('q')) {
      setSearchParams({});
    }
  };

  const symbol = storeSettings.currencySymbol || '৳';

  const filterControls = (
    <div className="space-y-8">
      <div>
        <h3 className="text-xs tracking-[0.18em] uppercase text-[#5E5B55] mb-3">Search</h3>
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search ensembles..."
          className="w-full px-3.5 py-2.5 bg-white border border-[#D8CFC2] text-sm text-[#191919] focus:outline-none focus:border-[#191919]"
        />
      </div>

      <div>
        <h3 className="text-xs tracking-[0.18em] uppercase text-[#5E5B55] mb-3">Category</h3>
        <div className="flex flex-col gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`text-left text-sm py-1 transition-colors ${
                selectedCategory === cat
                  ? 'text-[#191919] font-medium underline decoration-[#C6A66B] underline-offset-4'
                  : 'text-[#5E5B55] hover:text-[#191919]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs tracking-[0.18em] uppercase text-[#5E5B55] mb-3">Size</h3>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => setSelectedSize(size)}
              className={`px-3 py-1.5 text-xs border transition-colors ${
                selectedSize === size
                  ? 'bg-[#191919] text-white border-[#191919]'
                  : 'bg-white text-[#191919] border-[#D8CFC2] hover:border-[#191919]'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs tracking-[0.18em] uppercase text-[#5E5B55] mb-3">Color</h3>
        <div className="flex flex-wrap gap-2">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setSelectedColor(color)}
              className={`px-3 py-1.5 text-xs border transition-colors ${
                selectedColor === color
                  ? 'bg-[#191919] text-white border-[#191919]'
                  : 'bg-white text-[#191919] border-[#D8CFC2] hover:border-[#191919]'
              }`}
            >
              {color}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-xs tracking-[0.18em] uppercase text-[#5E5B55] mb-3">
          Price ({storeSettings.currencyCode || 'BDT'})
        </h3>
        <div className="flex flex-col gap-2 text-sm">
          {[
            { value: 'All', label: 'All Prices' },
            { value: 'under-15000', label: `Under ${symbol} 15,000` },
            { value: '15000-20000', label: `${symbol} 15,000 – ${symbol} 20,000` },
            { value: 'above-20000', label: `Above ${symbol} 20,000` },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPriceRange(opt.value)}
              className={`text-left py-1 transition-colors ${
                priceRange === opt.value
                  ? 'text-[#191919] font-medium underline decoration-[#C6A66B] underline-offset-4'
                  : 'text-[#5E5B55] hover:text-[#191919]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full py-2.5 border border-[#191919] text-xs tracking-[0.16em] uppercase text-[#191919] hover:bg-[#191919] hover:text-white transition-colors"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-16">
      <SeoHead
        title="Shop All Ensembles | CELESTA BD"
        description="Browse CELESTA BD's complete collection of traditional Bangladeshi wear, Pakistani luxury pret, and contemporary women's fashion."
        path="/shop"
      />

      <div className="pb-8 border-b border-[#E9E1D5] mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
            CELESTA Archive &amp; Seasonal Edit
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#191919]">Shop All</h1>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-[#D8CFC2] text-xs tracking-[0.14em] uppercase"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#5E5B55] tabular-nums hidden sm:inline">
              {filteredProducts.length} piece(s)
            </span>
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3.5 py-2.5 bg-white border border-[#D8CFC2] text-xs tracking-[0.08em] uppercase text-[#191919] focus:outline-none focus:border-[#191919]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3 pr-4">{filterControls}</aside>

        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E9E1D5] p-12 text-center">
              <h2 className="font-serif text-2xl text-[#191919] mb-2">No pieces found</h2>
              <p className="text-sm text-[#5E5B55] mb-6">
                Adjust your selected category, size, color, or search terms to view available pieces.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-6 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-[#191919]/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#F8F6F0] h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E9E1D5] mb-6">
              <span className="font-serif text-xl">Refine Selection</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterControls}
          </div>
        </div>
      ) : null}
    </div>
  );
};

import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Header: React.FC = () => {
  const {
    storeSettings,
    cartCount,
    wishlistIds,
    user,
    isAdmin,
    setIsCartOpen,
    setIsSearchOpen,
  } = useStore();
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const showAnnouncement =
    storeSettings.announcementEnabled &&
    Boolean(storeSettings.announcementText?.trim()) &&
    !announcementDismissed;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-xs tracking-[0.14em] uppercase whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-200 ${
      isActive
        ? 'border-[#C6A66B] text-[#191919]'
        : 'border-transparent text-[#5E5B55] hover:text-[#191919] hover:border-[#C6A66B]/60'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#F8F6F0]/95 backdrop-blur-sm border-b border-[#E9E1D5]">
      {showAnnouncement ? (
        <div className="bg-[#191919] text-[#F8F6F0] px-4 py-1.5 text-center relative flex items-center justify-center min-h-[32px]">
          <p className="text-[11px] tracking-[0.14em] uppercase truncate max-w-[85vw]">
            {storeSettings.announcementText}
          </p>
          <button
            type="button"
            onClick={() => setAnnouncementDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#F8F6F0]/70 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Brand Wordmark + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-2 text-[#191919] hover:text-[#C6A66B] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link
            to="/"
            className="font-serif text-2xl sm:text-[26px] tracking-[0.22em] uppercase text-[#191919] whitespace-nowrap shrink-0"
          >
            {storeSettings.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={storeSettings.brandName}
                className="h-7 w-auto object-contain"
              />
            ) : (
              'CELESTA'
            )}
          </Link>
        </div>

        {/* Zone 2: Clean Single-Line Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 xl:gap-9"
        >
          <NavLink to="/shop" className={navLinkClass}>
            Shop All
          </NavLink>
          <NavLink to="/collections/traditional-wear" className={navLinkClass}>
            Traditional
          </NavLink>
          <NavLink to="/collections/pakistani-collection" className={navLinkClass}>
            Pakistani
          </NavLink>
          <NavLink to="/collections/new-arrivals" className={navLinkClass}>
            New Arrivals
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
        </nav>

        {/* Zone 3: Utility Icons + Primary Bag Action */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search products"
            className="p-2 text-[#191919] hover:text-[#C6A66B] transition-colors"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
          </button>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative p-2 text-[#191919] hover:text-[#C6A66B] transition-colors hidden sm:inline-flex"
          >
            <Heart className="w-[18px] h-[18px]" strokeWidth={1.6} />
            {wishlistIds.length > 0 ? (
              <span className="absolute top-1 right-1 text-[10px] font-medium tabular-nums text-[#C6A66B]">
                {wishlistIds.length}
              </span>
            ) : null}
          </Link>

          <Link
            to={user ? (isAdmin ? '/admin' : '/account') : '/login'}
            aria-label={user ? 'My Account' : 'Sign In'}
            className="p-2 text-[#191919] hover:text-[#C6A66B] transition-colors inline-flex items-center gap-1.5"
          >
            <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
            {isAdmin ? (
              <span className="hidden md:inline text-[11px] tracking-[0.12em] uppercase text-[#5E5B55]">
                Admin
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label="Open shopping bag"
            className="inline-flex items-center gap-2 pl-2 pr-1 py-2 text-[#191919] hover:text-[#C6A66B] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
            <span className="text-xs tracking-[0.14em] uppercase tabular-nums">
              Bag ({cartCount})
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#191919]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-[#F8F6F0] h-full flex flex-col justify-between p-6 border-r border-[#E9E1D5]">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E9E1D5]">
                <span className="font-serif text-xl tracking-[0.22em] uppercase">CELESTA</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-[#191919]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-4">
                {[
                  { to: '/shop', label: 'Shop All' },
                  { to: '/collections/traditional-wear', label: 'Traditional Wear' },
                  { to: '/collections/pakistani-collection', label: 'Pakistani Collection' },
                  { to: '/collections/new-arrivals', label: 'New Arrivals' },
                  { to: '/collections/best-sellers', label: 'Best Sellers' },
                  { to: '/about', label: 'About CELESTA' },
                  { to: '/track-order', label: 'Track Order' },
                  { to: '/contact', label: 'Contact' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-sm tracking-[0.12em] uppercase text-[#191919] py-2 border-b border-[#E9E1D5]/60"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="pt-6 border-t border-[#E9E1D5] flex flex-col gap-3">
              <Link
                to="/wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs tracking-[0.14em] uppercase text-[#5E5B55]"
              >
                Wishlist ({wishlistIds.length})
              </Link>
              <Link
                to={user ? '/account' : '/login'}
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs tracking-[0.14em] uppercase text-[#191919]"
              >
                {user ? 'My Account' : 'Sign In / Register'}
              </Link>
              {isAdmin ? (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs tracking-[0.14em] uppercase text-[#C6A66B]"
                >
                  Admin Dashboard
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
};

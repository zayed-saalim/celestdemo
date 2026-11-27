import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { storeSettings, collections, isAdmin } = useStore();

  const visibleCollections = collections.filter((c) => c.isVisible).slice(0, 5);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#191919] text-[#F8F6F0] border-t border-[#2E2D2B]">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link
              to="/"
              className="font-serif text-2xl tracking-[0.22em] uppercase text-[#F8F6F0] block"
            >
              {storeSettings.brandName || 'CELESTA BD'}
            </Link>
            <p className="text-xs tracking-[0.16em] uppercase text-[#C6A66B]">
              {storeSettings.tagline || 'Elegance Beyond Time'}
            </p>
            <p className="text-sm text-[#CFCAC0] leading-relaxed max-w-xs">
              Online-first women&apos;s luxury fashion house in Bangladesh celebrating South Asian
              craftsmanship and contemporary poise.
            </p>
          </div>

          {/* Collections */}
          <div>
            <h3 className="text-xs tracking-[0.18em] uppercase text-[#C6A66B] mb-5">
              Collections
            </h3>
            <ul className="space-y-3 text-sm text-[#CFCAC0]">
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  All Ensembles
                </Link>
              </li>
              {visibleCollections.map((col) => (
                <li key={col.id}>
                  <Link
                    to={`/collections/${col.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {col.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Client Care & Policies */}
          <div>
            <h3 className="text-xs tracking-[0.18em] uppercase text-[#C6A66B] mb-5">
              Client Care
            </h3>
            <ul className="space-y-3 text-sm text-[#CFCAC0]">
              <li>
                <Link to="/track-order" className="hover:text-white transition-colors">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/shipping-policy" className="hover:text-white transition-colors">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/return-policy" className="hover:text-white transition-colors">
                  Return &amp; Exchange
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* House & Connect */}
          <div>
            <h3 className="text-xs tracking-[0.18em] uppercase text-[#C6A66B] mb-5">
              The House
            </h3>
            <ul className="space-y-3 text-sm text-[#CFCAC0]">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About CELESTA
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-white transition-colors">
                  My Account
                </Link>
              </li>
              {isAdmin ? (
                <li>
                  <Link to="/admin" className="text-[#C6A66B] hover:text-white transition-colors">
                    Admin Dashboard
                  </Link>
                </li>
              ) : null}
              {storeSettings.supportEmail ? (
                <li className="pt-2 text-xs text-[#A9A398]">
                  <a
                    href={`mailto:${storeSettings.supportEmail}`}
                    className="hover:text-white transition-colors"
                  >
                    {storeSettings.supportEmail}
                  </a>
                </li>
              ) : null}
              {storeSettings.supportPhone ? (
                <li className="text-xs text-[#A9A398] tabular-nums">
                  {storeSettings.supportPhone}
                </li>
              ) : null}
              {storeSettings.businessAddress ? (
                <li className="text-xs text-[#A9A398] leading-relaxed">
                  {storeSettings.businessAddress}
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Social Row */}
        <div className="mt-14 pt-8 border-t border-[#2E2D2B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A9A398]">
          <p>
            &copy; {year} {storeSettings.brandName || 'CELESTA BD'}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            {storeSettings.instagramUrl ? (
              <a
                href={storeSettings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors tracking-[0.12em] uppercase"
              >
                Instagram
              </a>
            ) : null}
            {storeSettings.facebookUrl ? (
              <a
                href={storeSettings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors tracking-[0.12em] uppercase"
              >
                Facebook
              </a>
            ) : null}
            {storeSettings.tiktokUrl ? (
              <a
                href={storeSettings.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors tracking-[0.12em] uppercase"
              >
                TikTok
              </a>
            ) : null}
            <span>Dhaka, Bangladesh · {storeSettings.currencyCode || 'BDT'}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

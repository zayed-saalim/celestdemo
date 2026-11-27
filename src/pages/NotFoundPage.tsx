import React from 'react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-2xl mx-auto px-6 py-24 lg:py-32 text-center">
      <SeoHead
        title="Page Not Found | CELESTA BD"
        description="The requested page could not be found."
        noIndex
      />
      <p className="text-xs tracking-[0.22em] uppercase text-[#9E7B3B] mb-3">404</p>
      <h1 className="font-serif text-4xl sm:text-5xl text-[#191919] mb-4">Page Not Found</h1>
      <p className="text-sm text-[#5E5B55] leading-relaxed mb-8">
        The page you are looking for has moved or no longer exists. Explore our latest collections
        instead.
      </p>
      <div className="flex justify-center gap-4">
        <Link
          to="/"
          className="px-7 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
        >
          Return Home
        </Link>
        <Link
          to="/shop"
          className="px-7 py-3 border border-[#191919] text-[#191919] text-xs tracking-[0.16em] uppercase"
        >
          Shop Collection
        </Link>
      </div>
    </div>
  );
};

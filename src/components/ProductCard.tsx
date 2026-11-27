import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/storeService';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { storeSettings, wishlistIds, toggleWishlist } = useStore();
  const isSaved = wishlistIds.includes(product.id);
  const symbol = storeSettings.currencySymbol || '৳';
  const hasSale = Boolean(product.salePrice && product.salePrice > 0 && product.salePrice < product.price);
  const primaryImage = product.images[0] || '';
  const alternateImage = product.images[1] || '';

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] bg-[#E9E1D5]/45 overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={primaryImage}
            alt={product.name}
            fallbackTitle={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {alternateImage ? (
            <SafeImage
              src={alternateImage}
              alt={`${product.name} alternate view`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
            />
          ) : null}
        </Link>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 flex items-center justify-center bg-white/85 backdrop-blur-xs text-[#191919] hover:text-[#C6A66B] transition-colors"
        >
          <Heart
            className="w-4 h-4"
            strokeWidth={1.6}
            fill={isSaved ? '#C6A66B' : 'none'}
            color={isSaved ? '#C6A66B' : 'currentColor'}
          />
        </button>
      </div>

      <div className="pt-4 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.14em] uppercase text-[#5E5B55]">
          <span className="truncate">{product.category}</span>
          {!product.isAvailable || product.stock <= 0 ? (
            <span className="text-[#8B3A3A] shrink-0">Sold Out</span>
          ) : hasSale ? (
            <span className="text-[#9E7B3B] shrink-0">Archive Offer</span>
          ) : product.isNewArrival ? (
            <span className="text-[#5E5B55] shrink-0">New</span>
          ) : null}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-lg sm:text-xl text-[#191919] group-hover:text-[#9E7B3B] transition-colors leading-snug line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="flex items-baseline gap-2.5 text-sm tabular-nums mt-0.5">
          {hasSale ? (
            <>
              <span className="font-medium text-[#191919]">
                {formatBDT(product.salePrice as number, symbol)}
              </span>
              <span className="text-[#777777] line-through text-xs">
                {formatBDT(product.price, symbol)}
              </span>
            </>
          ) : (
            <span className="font-medium text-[#191919]">{formatBDT(product.price, symbol)}</span>
          )}
        </div>
      </div>
    </article>
  );
};

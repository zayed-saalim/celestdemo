import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/storeService';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export const CartPage: React.FC = () => {
  const { cart, cartSubtotal, storeSettings, updateCartQuantity, removeFromCart } = useStore();
  const symbol = storeSettings.currencySymbol || '৳';
  const qualifiesFree =
    storeSettings.freeShippingThreshold > 0 &&
    cartSubtotal >= storeSettings.freeShippingThreshold;

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-16">
      <SeoHead
        title="Shopping Bag | CELESTA BD"
        description="Review your selected CELESTA BD ensembles before checkout."
        path="/cart"
        noIndex
      />

      <div className="pb-6 border-b border-[#E9E1D5] mb-10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">Your Selection</p>
        <h1 className="font-serif text-4xl text-[#191919]">Shopping Bag</h1>
      </div>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E9E1D5] p-12 text-center max-w-2xl mx-auto">
          <h2 className="font-serif text-3xl text-[#191919] mb-3">Your bag is currently empty</h2>
          <p className="text-sm text-[#5E5B55] mb-8">
            Discover our handwoven traditional wear and Pakistani luxury ensembles.
          </p>
          <Link
            to="/shop"
            className="inline-block px-8 py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
          >
            Browse Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 bg-white border border-[#E9E1D5] divide-y divide-[#E9E1D5]">
            {cart.map((item) => {
              const unit = item.salePrice && item.salePrice > 0 ? item.salePrice : item.price;
              return (
                <div key={item.id} className="p-6 flex gap-5 sm:gap-6 items-start">
                  <Link
                    to={`/product/${item.slug}`}
                    className="w-24 h-32 bg-[#E9E1D5]/40 shrink-0 overflow-hidden"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link
                          to={`/product/${item.slug}`}
                          className="font-serif text-xl text-[#191919] hover:text-[#9E7B3B]"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-[#5E5B55] mt-1">
                          Size {item.size} · {item.color}
                        </p>
                        <p className="text-xs text-[#5E5B55] mt-1 tabular-nums">
                          Unit Price: {formatBDT(unit, symbol)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-[#5E5B55] hover:text-[#191919]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-5">
                      <div className="inline-flex items-center border border-[#D8CFC2] bg-[#F8F6F0]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-2 text-[#191919]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-4 text-xs tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-2 text-[#191919]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-base font-medium text-[#191919] tabular-nums">
                        {formatBDT(unit * item.quantity, symbol)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#191919] pb-4 border-b border-[#E9E1D5]">
              Order Summary
            </h2>
            <div className="space-y-3 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#5E5B55]">Subtotal</span>
                <span className="text-[#191919] font-medium">
                  {formatBDT(cartSubtotal, symbol)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5E5B55]">Estimated Delivery</span>
                <span className="text-[#191919]">
                  {qualifiesFree
                    ? 'Complimentary'
                    : `${formatBDT(storeSettings.insideDhakaCharge, symbol)} – ${formatBDT(
                        storeSettings.outsideDhakaCharge,
                        symbol
                      )}`}
                </span>
              </div>
            </div>
            <div className="pt-4 border-t border-[#E9E1D5] flex justify-between items-baseline tabular-nums">
              <span className="text-xs tracking-[0.14em] uppercase text-[#5E5B55]">Total</span>
              <span className="text-xl font-medium text-[#191919]">
                {formatBDT(cartSubtotal, symbol)}
              </span>
            </div>
            <Link
              to="/checkout"
              className="block w-full py-3.5 text-center bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors"
            >
              Proceed to Checkout
            </Link>
            <Link
              to="/shop"
              className="block w-full py-3 text-center border border-[#D8CFC2] text-xs tracking-[0.16em] uppercase text-[#191919] hover:border-[#191919]"
            >
              Continue Shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/storeService';
import { SafeImage } from './SafeImage';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    storeSettings,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  if (!isCartOpen) return null;

  const threshold = storeSettings.freeShippingThreshold || 0;
  const remainingForFree = Math.max(0, threshold - cartSubtotal);
  const symbol = storeSettings.currencySymbol || '৳';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#191919]/45 transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <aside
        aria-label="Shopping Bag"
        className="relative w-full max-w-md bg-[#F8F6F0] h-full flex flex-col justify-between border-l border-[#E9E1D5] shadow-2xl"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E9E1D5] flex items-center justify-between bg-white">
          <div>
            <h2 className="font-serif text-2xl text-[#191919]">Shopping Bag</h2>
            <p className="text-xs text-[#5E5B55] mt-0.5 tabular-nums">
              {cart.reduce((s, i) => s + i.quantity, 0)} piece(s) selected
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#5E5B55] hover:text-[#191919] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Notice */}
        {threshold > 0 && cart.length > 0 ? (
          <div className="px-6 py-3 bg-[#E9E1D5]/55 border-b border-[#E9E1D5] text-xs text-[#191919]">
            {remainingForFree === 0 ? (
              <span>Your order qualifies for complimentary nationwide delivery.</span>
            ) : (
              <span>
                Add <strong className="tabular-nums">{formatBDT(remainingForFree, symbol)}</strong>{' '}
                more for complimentary delivery across Bangladesh.
              </span>
            )}
          </div>
        ) : null}

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="font-serif text-2xl text-[#191919] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#5E5B55] max-w-xs mb-6">
                Explore our seasonal Traditional Wear and Pakistani Luxury ensembles.
              </p>
              <Link
                to="/shop"
                onClick={() => setIsCartOpen(false)}
                className="px-7 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors"
              >
                Explore Shop
              </Link>
            </div>
          ) : (
            cart.map((item) => {
              const unit = item.salePrice && item.salePrice > 0 ? item.salePrice : item.price;
              return (
                <div
                  key={item.id}
                  className="flex gap-4 pb-6 border-b border-[#E9E1D5] last:border-b-0"
                >
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={() => setIsCartOpen(false)}
                    className="w-20 h-28 bg-[#E9E1D5]/40 shrink-0 overflow-hidden"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={() => setIsCartOpen(false)}
                          className="font-serif text-lg leading-snug text-[#191919] hover:text-[#C6A66B] transition-colors line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1 text-[#5E5B55] hover:text-[#191919] transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#5E5B55] mt-1">
                        Size {item.size} · {item.color}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[#D8CFC2] bg-white">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#191919] hover:bg-[#F8F6F0]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#191919] hover:bg-[#F8F6F0]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="text-sm font-medium text-[#191919] tabular-nums">
                        {formatBDT(unit * item.quantity, symbol)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 ? (
          <div className="p-6 border-t border-[#E9E1D5] bg-white space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs tracking-[0.16em] uppercase text-[#5E5B55]">Subtotal</span>
              <span className="text-lg font-medium text-[#191919] tabular-nums">
                {formatBDT(cartSubtotal, symbol)}
              </span>
            </div>
            <p className="text-xs text-[#5E5B55]">
              Delivery charges calculated at checkout. Cash on Delivery available nationwide.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="py-3 text-center border border-[#191919] text-[#191919] text-xs tracking-[0.16em] uppercase hover:bg-[#F8F6F0] transition-colors whitespace-nowrap"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="py-3 text-center bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors whitespace-nowrap"
              >
                Checkout
              </Link>
            </div>
          </div>
        ) : null}
      </aside>
    </div>
  );
};

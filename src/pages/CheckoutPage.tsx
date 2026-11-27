import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { BANGLADESH_DISTRICTS } from '../data/defaults';
import { formatBDT, normalizePhoneDigits, placeOrderAtomic } from '../lib/storeService';
import { OrderItem, PaymentMethod } from '../types';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export const CheckoutPage: React.FC = () => {
  const { cart, cartSubtotal, storeSettings, user, userProfile, clearCart, showToast } =
    useStore();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (userProfile) {
      setFullName((prev) => prev || userProfile.fullName || '');
      setPhone((prev) => prev || userProfile.phone || '');
      setEmail((prev) => prev || userProfile.email || '');
      setAddress((prev) => prev || userProfile.defaultAddress || '');
      setDistrict((prev) => prev || userProfile.defaultDistrict || 'Dhaka');
      setArea((prev) => prev || userProfile.defaultArea || '');
    } else if (user?.email) {
      setEmail((prev) => prev || user.email || '');
      setFullName((prev) => prev || user.displayName || '');
    }
  }, [userProfile, user]);

  const isBankConfigured = Boolean(
    storeSettings.bankTransferEnabled &&
      storeSettings.bankAccountNumber.trim() &&
      storeSettings.bankName.trim()
  );

  useEffect(() => {
    if (!storeSettings.codEnabled && isBankConfigured) {
      setPaymentMethod('bank_transfer');
    } else {
      setPaymentMethod('cod');
    }
  }, [storeSettings.codEnabled, isBankConfigured]);

  const qualifiesFreeShipping =
    storeSettings.freeShippingThreshold > 0 &&
    cartSubtotal >= storeSettings.freeShippingThreshold;

  const deliveryCharge = useMemo(() => {
    if (cart.length === 0 || qualifiesFreeShipping) return 0;
    return district === 'Dhaka'
      ? storeSettings.insideDhakaCharge
      : storeSettings.outsideDhakaCharge;
  }, [cart.length, qualifiesFreeShipping, district, storeSettings]);

  const total = cartSubtotal + deliveryCharge;
  const symbol = storeSettings.currencySymbol || '৳';

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (cart.length === 0) {
      setErrorMsg('Your shopping bag is empty.');
      return;
    }

    const phoneDigits = normalizePhoneDigits(phone);
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setErrorMsg('Please enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).');
      return;
    }
    if (address.trim().length < 5) {
      setErrorMsg('Please enter your complete street/house delivery address.');
      return;
    }
    if (area.trim().length < 2) {
      setErrorMsg('Please enter your area or thana (e.g. Banani, Dhanmondi, Agrabad).');
      return;
    }
    if (paymentMethod === 'cod' && !storeSettings.codEnabled) {
      setErrorMsg('Cash on Delivery is currently unavailable.');
      return;
    }
    if (paymentMethod === 'bank_transfer' && !isBankConfigured) {
      setErrorMsg('Bank Transfer is not configured yet. Please select Cash on Delivery.');
      return;
    }

    setSubmitting(true);
    try {
      const orderItems: OrderItem[] = cart.map((c) => {
        const unitPrice = c.salePrice && c.salePrice > 0 ? c.salePrice : c.price;
        return {
          productId: c.productId,
          slug: c.slug,
          name: c.name,
          image: c.image,
          size: c.size,
          color: c.color,
          unitPrice,
          quantity: c.quantity,
          lineTotal: unitPrice * c.quantity,
        };
      });

      const createdOrder = await placeOrderAtomic({
        userId: user?.uid || 'guest',
        customerName: fullName,
        phone,
        email,
        address,
        district,
        area,
        deliveryInstructions,
        items: orderItems,
        subtotal: cartSubtotal,
        deliveryCharge,
        total,
        paymentMethod,
      });

      sessionStorage.setItem(
        `celesta_order_${createdOrder.orderNumber}`,
        JSON.stringify(createdOrder)
      );
      clearCart();
      showToast(`Order ${createdOrder.orderNumber} confirmed.`);
      navigate(`/order-confirmation/${createdOrder.orderNumber}`);
    } catch (err) {
      console.error('Order placement failed:', err);
      setErrorMsg(
        err instanceof Error && err.message.startsWith('{')
          ? 'Unable to place order due to validation or permission rules. Please check all required fields.'
          : err instanceof Error
            ? err.message
            : 'Unable to place your order. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <SeoHead
          title="Checkout | CELESTA BD"
          description="Complete your CELESTA BD order."
          path="/checkout"
          noIndex
        />
        <h1 className="font-serif text-4xl mb-3">Your bag is empty</h1>
        <p className="text-sm text-[#5E5B55] mb-8">
          Please add at least one piece before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-block px-8 py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-16">
      <SeoHead
        title="Checkout | CELESTA BD"
        description="Complete your order with Cash on Delivery across Bangladesh."
        path="/checkout"
        noIndex
      />

      <div className="pb-6 border-b border-[#E9E1D5] mb-10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
          Complimentary Inspection &amp; Care
        </p>
        <h1 className="font-serif text-4xl text-[#191919]">Checkout</h1>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Delivery & Payment Form */}
        <div className="lg:col-span-7 space-y-8">
          {errorMsg ? (
            <div
              role="alert"
              className="bg-[#FDF2F2] border border-[#8B3A3A] text-[#8B3A3A] px-5 py-4 text-sm"
            >
              {errorMsg}
            </div>
          ) : null}

          <section className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5]">
              1. Delivery Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Recipient full name"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                />
              </div>

              <div>
                <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                  Mobile Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm tabular-nums focus:outline-none focus:border-[#191919]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                Email Address (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="For order updates"
                className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                  District *
                </label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                >
                  {BANGLADESH_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                  Area / City / Thana *
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g. Gulshan 2, Dhanmondi"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                Full Delivery Address *
              </label>
              <textarea
                rows={3}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Block/Sector, Apartment / Floor"
                className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
              />
            </div>

            <div>
              <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                Delivery Instructions (Optional)
              </label>
              <input
                type="text"
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                placeholder="Preferred delivery window or gate note"
                className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
              />
            </div>
          </section>

          <section className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5]">
              2. Payment Method
            </h2>

            {/* Cash on Delivery */}
            <label
              className={`block p-4 border cursor-pointer transition-colors ${
                paymentMethod === 'cod'
                  ? 'border-[#191919] bg-[#F8F6F0]'
                  : 'border-[#E9E1D5] bg-white'
              } ${!storeSettings.codEnabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  disabled={!storeSettings.codEnabled}
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-[#191919]"
                />
                <div>
                  <p className="text-sm font-medium text-[#191919]">Cash on Delivery (COD)</p>
                  <p className="text-xs text-[#5E5B55] mt-1">
                    {storeSettings.codEnabled
                      ? 'Pay in cash directly to our courier partner upon delivery across Bangladesh.'
                      : 'Cash on Delivery is currently disabled by the administrator.'}
                  </p>
                </div>
              </div>
            </label>

            {/* Bank Transfer */}
            <label
              className={`block p-4 border transition-colors ${
                !isBankConfigured
                  ? 'border-[#E9E1D5] bg-[#F8F6F0]/60 opacity-60 cursor-not-allowed'
                  : paymentMethod === 'bank_transfer'
                    ? 'border-[#191919] bg-[#F8F6F0] cursor-pointer'
                    : 'border-[#E9E1D5] bg-white cursor-pointer'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bank_transfer"
                  disabled={!isBankConfigured}
                  checked={paymentMethod === 'bank_transfer'}
                  onChange={() => setPaymentMethod('bank_transfer')}
                  className="mt-1 accent-[#191919]"
                />
                <div>
                  <p className="text-sm font-medium text-[#191919]">
                    Bank Transfer {!isBankConfigured ? '(Currently Unavailable)' : ''}
                  </p>
                  {isBankConfigured ? (
                    <div className="text-xs text-[#5E5B55] mt-2 space-y-1">
                      <p>Bank: {storeSettings.bankName}</p>
                      <p>Account Name: {storeSettings.bankAccountName}</p>
                      <p className="tabular-nums">Account No: {storeSettings.bankAccountNumber}</p>
                      {storeSettings.bankBranch ? <p>Branch: {storeSettings.bankBranch}</p> : null}
                      {storeSettings.bankRoutingNumber ? (
                        <p className="tabular-nums">Routing: {storeSettings.bankRoutingNumber}</p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-xs text-[#5E5B55] mt-1">
                      Bank Transfer remains disabled until verified account details are provided by
                      the store administrator.
                    </p>
                  )}
                </div>
              </div>
            </label>

            <p className="text-xs text-[#5E5B55] pt-1">
              Online mobile wallets and card gateways will appear here once payment credentials are
              connected.
            </p>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-6">
          <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5]">
            Order Summary
          </h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => {
              const unit = item.salePrice && item.salePrice > 0 ? item.salePrice : item.price;
              return (
                <div key={item.id} className="flex gap-3.5 items-center">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-18 object-cover bg-[#E9E1D5]/40 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-base text-[#191919] truncate">{item.name}</p>
                    <p className="text-xs text-[#5E5B55]">
                      {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-[#191919] tabular-nums shrink-0">
                    {formatBDT(unit * item.quantity, symbol)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="border-t border-[#E9E1D5] pt-4 space-y-2.5 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#5E5B55]">Subtotal</span>
              <span>{formatBDT(cartSubtotal, symbol)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5E5B55]">
                Delivery ({district === 'Dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})
              </span>
              <span>
                {deliveryCharge === 0 ? 'Complimentary' : formatBDT(deliveryCharge, symbol)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5E5B55]">Discount</span>
              <span>{formatBDT(0, symbol)}</span>
            </div>
          </div>

          <div className="border-t border-[#E9E1D5] pt-4 flex justify-between items-baseline tabular-nums">
            <span className="text-xs tracking-[0.16em] uppercase text-[#5E5B55]">
              Final Total
            </span>
            <span className="text-2xl font-medium text-[#191919]">{formatBDT(total, symbol)}</span>
          </div>

          <button
            type="submit"
            disabled={submitting || (!storeSettings.codEnabled && !isBankConfigured)}
            className="w-full py-4 bg-[#191919] text-white text-xs tracking-[0.18em] uppercase hover:bg-[#333333] transition-colors disabled:opacity-50"
          >
            {submitting ? 'Confirming Order...' : 'Place Order'}
          </button>
        </aside>
      </form>
    </div>
  );
};

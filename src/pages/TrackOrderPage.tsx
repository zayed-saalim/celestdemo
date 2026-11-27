import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { formatBDT, lookupOrderTracking } from '../lib/storeService';
import { OrderStatus, OrderTracking } from '../types';
import { SeoHead } from '../components/SeoHead';

const TRACKING_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export const TrackOrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { storeSettings } = useStore();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OrderTracking | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const symbol = storeSettings.currencySymbol || '৳';

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setNotFound(false);
    setResult(null);

    if (!orderNumber.trim() || !phone.trim()) {
      setErrorMsg('Please enter both your Order Number and Phone Number.');
      return;
    }

    setLoading(true);
    try {
      const data = await lookupOrderTracking(orderNumber, phone);
      if (!data) {
        setNotFound(true);
      } else {
        setResult(data);
      }
    } catch {
      setErrorMsg('Unable to look up tracking details right now. Please verify your entries.');
    } finally {
      setLoading(false);
    }
  };

  const activeStepIdx = result ? TRACKING_STEPS.indexOf(result.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 lg:py-20">
      <SeoHead
        title="Track Your Order | CELESTA BD"
        description="Track the delivery status of your CELESTA BD order across Bangladesh using your order number and phone number."
        path="/track-order"
      />

      <div className="text-center mb-10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">Client Care</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#191919] mb-3">Track Your Order</h1>
        <p className="text-sm text-[#5E5B55] max-w-md mx-auto">
          Enter your CELESTA order number and the mobile number used at checkout to check live
          status.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
              Order Number
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. CEL-261127-4821"
              className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm font-mono uppercase focus:outline-none focus:border-[#191919]"
            />
          </div>
          <div>
            <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
              Checkout Phone Number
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

        {errorMsg ? <p className="text-xs text-[#8B3A3A]">{errorMsg}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors disabled:opacity-50"
        >
          {loading ? 'Checking Status...' : 'Check Order Status'}
        </button>
      </form>

      {notFound ? (
        <div className="mt-8 bg-white border border-[#E9E1D5] p-6 text-center text-sm text-[#5E5B55]">
          No order matched that Order Number and Phone Number combination. Please verify both
          fields and try again.
        </div>
      ) : null}

      {result ? (
        <div className="mt-8 bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E9E1D5]">
            <div>
              <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55]">Order Reference</p>
              <p className="font-mono text-lg text-[#191919] mt-0.5">{result.orderNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55]">Current Status</p>
              <p className="font-serif text-2xl text-[#191919] mt-0.5">{result.status}</p>
            </div>
          </div>

          {result.status === 'Cancelled' ? (
            <div className="bg-[#FDF2F2] border border-[#8B3A3A]/30 p-4 text-sm text-[#8B3A3A]">
              This order has been cancelled.
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 text-center pt-2">
              {TRACKING_STEPS.map((step, idx) => {
                const completed = idx <= activeStepIdx;
                return (
                  <div key={step} className="space-y-2">
                    <div
                      className={`h-1.5 w-full ${
                        completed ? 'bg-[#C6A66B]' : 'bg-[#E9E1D5]'
                      }`}
                    />
                    <p
                      className={`text-[11px] uppercase tracking-[0.08em] ${
                        completed ? 'text-[#191919] font-medium' : 'text-[#777777]'
                      }`}
                    >
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E9E1D5] text-xs tabular-nums">
            <div>
              <span className="text-[#5E5B55] block">Destination</span>
              <span className="text-[#191919] font-medium">
                {result.area}, {result.district}
              </span>
            </div>
            <div>
              <span className="text-[#5E5B55] block">Items</span>
              <span className="text-[#191919] font-medium">{result.itemCount} piece(s)</span>
            </div>
            <div>
              <span className="text-[#5E5B55] block">Payment</span>
              <span className="text-[#191919] font-medium">
                {result.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Bank Transfer'}
              </span>
            </div>
            <div>
              <span className="text-[#5E5B55] block">Total</span>
              <span className="text-[#191919] font-medium">{formatBDT(result.total, symbol)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

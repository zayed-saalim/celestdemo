import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../lib/storeService';
import { Order } from '../types';
import { SeoHead } from '../components/SeoHead';

export const OrderConfirmationPage: React.FC = () => {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { storeSettings } = useStore();
  const symbol = storeSettings.currencySymbol || '৳';

  const order = useMemo<Order | null>(() => {
    if (!orderNumber) return null;
    try {
      const raw = sessionStorage.getItem(`celesta_order_${orderNumber}`);
      return raw ? (JSON.parse(raw) as Order) : null;
    } catch {
      return null;
    }
  }, [orderNumber]);

  return (
    <div className="max-w-3xl mx-auto px-6 py-16 lg:py-24">
      <SeoHead
        title={`Order ${orderNumber || 'Confirmed'} | CELESTA BD`}
        description="Your CELESTA BD order has been received."
        noIndex
      />

      <div className="bg-white border border-[#E9E1D5] p-8 sm:p-12">
        <div className="flex items-center gap-3 text-[#191919] mb-4">
          <CheckCircle2 className="w-7 h-7 text-[#C6A66B]" strokeWidth={1.6} />
          <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55]">
            Order Placed Successfully
          </p>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl text-[#191919] mb-3">
          Thank you{order ? `, ${order.customerName}` : ''}
        </h1>
        <p className="text-sm text-[#5E5B55] leading-relaxed mb-8">
          Your order reference is{' '}
          <strong className="font-mono text-[#191919]">{orderNumber}</strong>. Please keep this
          order number along with your phone number to track delivery progress.
        </p>

        {order ? (
          <div className="space-y-6 border-t border-[#E9E1D5] pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div>
                <h2 className="text-xs tracking-[0.16em] uppercase text-[#5E5B55] mb-2">
                  Delivery Destination
                </h2>
                <p className="text-[#191919] font-medium">{order.customerName}</p>
                <p className="text-[#5E5B55] tabular-nums">{order.phone}</p>
                <p className="text-[#5E5B55] mt-1">
                  {order.address}, {order.area}, {order.district}
                </p>
              </div>
              <div>
                <h2 className="text-xs tracking-[0.16em] uppercase text-[#5E5B55] mb-2">
                  Payment &amp; Status
                </h2>
                <p className="text-[#191919]">
                  Method:{' '}
                  {order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Bank Transfer'}
                </p>
                <p className="text-[#5E5B55]">Status: {order.status}</p>
                <p className="text-[#191919] font-medium mt-1 tabular-nums">
                  Total Payable: {formatBDT(order.total, symbol)}
                </p>
              </div>
            </div>

            <div className="border-t border-[#E9E1D5] pt-5">
              <h2 className="text-xs tracking-[0.16em] uppercase text-[#5E5B55] mb-3">
                Ordered Pieces
              </h2>
              <div className="divide-y divide-[#E9E1D5]/70 text-sm">
                {order.items.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between gap-4">
                    <span>
                      {item.name} ({item.size}, {item.color}) × {item.quantity}
                    </span>
                    <span className="tabular-nums font-medium">
                      {formatBDT(item.lineTotal, symbol)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-8 pt-6 border-t border-[#E9E1D5] flex flex-wrap gap-4">
          <Link
            to={`/track-order?order=${encodeURIComponent(orderNumber || '')}`}
            className="px-7 py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors"
          >
            Track Order
          </Link>
          <Link
            to="/shop"
            className="px-7 py-3.5 border border-[#191919] text-[#191919] text-xs tracking-[0.16em] uppercase hover:bg-[#F8F6F0] transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
};

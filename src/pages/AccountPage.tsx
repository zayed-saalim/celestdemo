import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { BANGLADESH_DISTRICTS } from '../data/defaults';
import {
  cancelOwnOrderAtomic,
  formatBDT,
  subscribeUserOrders,
  updateUserProfile,
} from '../lib/storeService';
import { Order } from '../types';
import { SeoHead } from '../components/SeoHead';

export const AccountPage: React.FC = () => {
  const { user, userProfile, isAdmin, authReady, storeSettings, signOutUser, showToast } =
    useStore();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<Order[]>([]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [defaultDistrict, setDefaultDistrict] = useState('Dhaka');
  const [defaultArea, setDefaultArea] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authReady && !user) {
      navigate('/login', { replace: true });
    }
  }, [authReady, user, navigate]);

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName || '');
      setPhone(userProfile.phone || '');
      setDefaultDistrict(userProfile.defaultDistrict || 'Dhaka');
      setDefaultArea(userProfile.defaultArea || '');
      setDefaultAddress(userProfile.defaultAddress || '');
    }
  }, [userProfile]);

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeUserOrders(user.uid, setOrders);
    return () => unsub();
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        fullName,
        phone,
        defaultDistrict,
        defaultArea,
        defaultAddress,
      });
      showToast('Delivery preferences updated.');
    } catch {
      showToast('Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOrder = async (order: Order) => {
    if (order.status !== 'Pending') return;
    try {
      await cancelOwnOrderAtomic(order.id, order.trackingKey);
      showToast(`Order ${order.orderNumber} cancelled.`);
    } catch {
      showToast('Unable to cancel this order.');
    }
  };

  if (!user) return null;

  const symbol = storeSettings.currencySymbol || '৳';

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-16">
      <SeoHead
        title="My Account | CELESTA BD"
        description="Manage your CELESTA BD profile and order history."
        path="/account"
        noIndex
      />

      <div className="pb-6 border-b border-[#E9E1D5] mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
            Client Profile
          </p>
          <h1 className="font-serif text-4xl text-[#191919]">
            {userProfile?.fullName || user.displayName || 'My Account'}
          </h1>
          <p className="text-xs text-[#5E5B55] mt-1">{user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin ? (
            <Link
              to="/admin"
              className="px-5 py-2.5 bg-[#C6A66B] text-white text-xs tracking-[0.14em] uppercase"
            >
              Open Admin Dashboard
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="px-5 py-2.5 border border-[#191919] text-[#191919] text-xs tracking-[0.14em] uppercase hover:bg-[#191919] hover:text-white transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Saved Delivery Preferences */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5]">
            Delivery Preferences
          </h2>

          <div>
            <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
            />
          </div>

          <div>
            <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-1.5">
              Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm tabular-nums focus:outline-none focus:border-[#191919]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-1.5">
                District
              </label>
              <select
                value={defaultDistrict}
                onChange={(e) => setDefaultDistrict(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
              >
                {BANGLADESH_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-1.5">
                Area
              </label>
              <input
                type="text"
                value={defaultArea}
                onChange={(e) => setDefaultArea(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-1.5">
              Default Address
            </label>
            <textarea
              rows={3}
              value={defaultAddress}
              onChange={(e) => setDefaultAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        {/* Order History */}
        <div className="lg:col-span-7 bg-white border border-[#E9E1D5] p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-[#191919] pb-3 border-b border-[#E9E1D5] mb-6">
            Order History
          </h2>

          {orders.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5E5B55]">
              <p className="mb-4">You have not placed any orders with this account yet.</p>
              <Link
                to="/shop"
                className="inline-block px-6 py-2.5 bg-[#191919] text-white text-xs tracking-[0.14em] uppercase"
              >
                Explore Shop
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="border border-[#E9E1D5] p-5 space-y-3 bg-[#F8F6F0]/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-medium text-[#191919]">
                        {order.orderNumber}
                      </span>
                      <span className="text-xs text-[#5E5B55] ml-3">
                        {order.area}, {order.district}
                      </span>
                    </div>
                    <span className="text-xs tracking-[0.12em] uppercase font-medium text-[#191919]">
                      {order.status}
                    </span>
                  </div>

                  <div className="text-xs text-[#5E5B55] space-y-1">
                    {order.items.map((item, idx) => (
                      <p key={idx}>
                        {item.name} ({item.size}, {item.color}) × {item.quantity}
                      </p>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#E9E1D5] text-sm">
                    <span className="font-medium tabular-nums">
                      Total: {formatBDT(order.total, symbol)}
                    </span>
                    <div className="flex items-center gap-4">
                      {order.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(order)}
                          className="text-xs uppercase tracking-[0.12em] text-[#8B3A3A] hover:underline"
                        >
                          Cancel Order
                        </button>
                      ) : null}
                      <Link
                        to={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
                        className="text-xs uppercase tracking-[0.12em] text-[#191919] underline underline-offset-4"
                      >
                        Track
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

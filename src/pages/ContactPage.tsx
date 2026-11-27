import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { normalizePhoneDigits, submitContactMessage } from '../lib/storeService';
import { SeoHead } from '../components/SeoHead';

export const ContactPage: React.FC = () => {
  const { storeSettings, showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const whatsappDigits = normalizePhoneDigits(storeSettings.whatsappNumber || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (name.trim().length < 2 || message.trim().length < 5) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, phone, subject, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Your message has been sent to our client care team.');
    } catch {
      setErrorMsg('Unable to send message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-12 lg:py-20">
      <SeoHead
        title="Contact Client Care | CELESTA BD"
        description="Reach CELESTA BD client care for sizing assistance, order inquiries, or styling support."
        path="/contact"
      />

      <div className="pb-8 border-b border-[#E9E1D5] mb-12">
        <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">Client Care</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#191919]">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left: Direct Channels */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white border border-[#E9E1D5] p-6 sm:p-8 space-y-6">
            <h2 className="font-serif text-2xl text-[#191919]">House Concierge</h2>

            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55] mb-1">
                  Support Email
                </p>
                {storeSettings.supportEmail ? (
                  <a
                    href={`mailto:${storeSettings.supportEmail}`}
                    className="text-[#191919] underline decoration-[#C6A66B] underline-offset-4"
                  >
                    {storeSettings.supportEmail}
                  </a>
                ) : (
                  <p className="text-[#777777]">To be configured in Admin Store Settings</p>
                )}
              </div>

              <div>
                <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55] mb-1">
                  Client Care Phone
                </p>
                {storeSettings.supportPhone ? (
                  <p className="text-[#191919] tabular-nums">{storeSettings.supportPhone}</p>
                ) : (
                  <p className="text-[#777777]">To be configured in Admin Store Settings</p>
                )}
              </div>

              <div>
                <p className="text-xs tracking-[0.14em] uppercase text-[#5E5B55] mb-1">
                  Business Address
                </p>
                {storeSettings.businessAddress ? (
                  <p className="text-[#191919] leading-relaxed">{storeSettings.businessAddress}</p>
                ) : (
                  <p className="text-[#777777]">To be configured in Admin Store Settings</p>
                )}
              </div>
            </div>

            {whatsappDigits ? (
              <div className="pt-4 border-t border-[#E9E1D5]">
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Message on WhatsApp
                </a>
              </div>
            ) : null}

            {(storeSettings.instagramUrl || storeSettings.facebookUrl || storeSettings.tiktokUrl) ? (
              <div className="pt-4 border-t border-[#E9E1D5] flex flex-wrap gap-5 text-xs tracking-[0.14em] uppercase">
                {storeSettings.instagramUrl ? (
                  <a
                    href={storeSettings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#191919] hover:text-[#9E7B3B]"
                  >
                    Instagram
                  </a>
                ) : null}
                {storeSettings.facebookUrl ? (
                  <a
                    href={storeSettings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#191919] hover:text-[#9E7B3B]"
                  >
                    Facebook
                  </a>
                ) : null}
                {storeSettings.tiktokUrl ? (
                  <a
                    href={storeSettings.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#191919] hover:text-[#9E7B3B]"
                  >
                    TikTok
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7 bg-white border border-[#E9E1D5] p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-[#191919] mb-6">Send an Inquiry</h2>

          {submitted ? (
            <div className="bg-[#F8F6F0] border border-[#C6A66B] p-6 text-sm text-[#191919]">
              Thank you for reaching out. Our client care team has received your inquiry.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {errorMsg ? <p className="text-xs text-[#8B3A3A]">{errorMsg}</p> : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                  />
                </div>
                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                  />
                </div>
                <div>
                  <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Sizing, Order Inquiry, Styling..."
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs tracking-[0.12em] uppercase text-[#5E5B55] mb-2">
                  Message *
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F0] border border-[#D8CFC2] text-sm focus:outline-none focus:border-[#191919]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors disabled:opacity-50"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

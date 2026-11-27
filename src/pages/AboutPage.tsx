import React from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../data/defaults';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';

export const AboutPage: React.FC = () => {
  return (
    <div>
      <SeoHead
        title="About CELESTA | Elegance Beyond Time"
        description="Discover the philosophy, craftsmanship, and modern South Asian heritage behind CELESTA BD, an online-first luxury women's fashion house in Bangladesh."
        path="/about"
        image={IMAGES.atelierCraft}
      />

      {/* Editorial Banner */}
      <section className="bg-white border-b border-[#E9E1D5]">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9E7B3B]">
              The House of CELESTA
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#191919] leading-[1.08]">
              Elegance Beyond Time
            </h1>
            <p className="text-base text-[#5E5B55] leading-relaxed">
              CELESTA BD is an online-first women&apos;s fashion house in Bangladesh dedicated to
              timeless femininity, tactile craftsmanship, and quiet luxury.
            </p>
          </div>
          <div className="lg:col-span-6 aspect-[4/3] overflow-hidden bg-[#E9E1D5]/40">
            <SafeImage
              src={IMAGES.atelierCraft}
              alt="CELESTA BD handloom silk and zari embroidery craft"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Philosophy & Craft Pillars */}
      <section className="max-w-[1440px] mx-auto px-6 sm:px-8 lg:px-12 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <div className="aspect-[3/4] overflow-hidden bg-[#E9E1D5]/40">
              <SafeImage
                src={IMAGES.jamdaniIvory}
                alt="CELESTA BD handwoven jamdani silhouette"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-10 lg:pl-6">
            <div>
              <h2 className="font-serif text-3xl text-[#191919] mb-4">Our Vision</h2>
              <p className="text-sm sm:text-base text-[#5E5B55] leading-relaxed">
                We believe true elegance never relies on excess. Each CELESTA collection pairs the
                richness of South Asian textile traditions—handwoven Jamdani, fine raw silk, sheer
                organza, and detailed Pakistani threadwork—with disciplined modern proportions and a
                calm, enduring palette.
              </p>
            </div>

            <div className="border-t border-[#E9E1D5] pt-8 grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div>
                <h3 className="font-serif text-2xl text-[#191919] mb-2">01. Material Integrity</h3>
                <p className="text-sm text-[#5E5B55] leading-relaxed">
                  We prioritize breathable natural weaves, soft malmal linings, and thoughtful
                  embroidery density so every piece feels as graceful as it looks.
                </p>
              </div>
              <div>
                <h3 className="font-serif text-2xl text-[#191919] mb-2">02. Modern Heritage</h3>
                <p className="text-sm text-[#5E5B55] leading-relaxed">
                  From traditional Bangladeshi festive drapes to refined Pakistani luxury pret,
                  every silhouette is edited for contemporary women.
                </p>
              </div>
            </div>

            <div className="border-t border-[#E9E1D5] pt-8">
              <Link
                to="/shop"
                className="inline-block px-8 py-3.5 bg-[#191919] text-white text-xs tracking-[0.16em] uppercase hover:bg-[#333333] transition-colors"
              >
                Explore the Collection
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

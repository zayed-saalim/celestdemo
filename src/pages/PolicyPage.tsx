import React from 'react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';

export type PolicyKind = 'faq' | 'shipping' | 'return' | 'privacy' | 'terms';

interface PolicyPageProps {
  kind: PolicyKind;
}

export const PolicyPage: React.FC<PolicyPageProps> = ({ kind }) => {
  const { storeSettings } = useStore();

  const metaMap: Record<
    PolicyKind,
    { title: string; subtitle: string; path: string; content: string }
  > = {
    faq: {
      title: 'Frequently Asked Questions',
      subtitle: 'Client Care & Guidance',
      path: '/faq',
      content: storeSettings.faqContent,
    },
    shipping: {
      title: 'Shipping Policy',
      subtitle: 'Bangladesh Nationwide Delivery',
      path: '/shipping-policy',
      content: storeSettings.shippingPolicy,
    },
    return: {
      title: 'Return & Exchange Policy',
      subtitle: 'Quality & Client Assurance',
      path: '/return-policy',
      content: storeSettings.returnPolicy,
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'Data Stewardship',
      path: '/privacy-policy',
      content: storeSettings.privacyPolicy,
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle: 'Store Terms',
      path: '/terms',
      content: storeSettings.termsPolicy,
    },
  };

  const current = metaMap[kind];
  const paragraphs = (current.content || '').split(/\n\n+/).filter(Boolean);

  const faqStructuredData =
    kind === 'faq'
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: paragraphs
            .map((block) => {
              const lines = block.split('\n');
              const qLine = lines.find((l) => l.startsWith('Q:'))?.replace(/^Q:\s*/, '').trim();
              const aLine = lines.find((l) => l.startsWith('A:'))?.replace(/^A:\s*/, '').trim();
              if (!qLine || !aLine) return null;
              return {
                '@type': 'Question',
                name: qLine,
                acceptedAnswer: { '@type': 'Answer', text: aLine },
              };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null),
        }
      : undefined;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 lg:py-20">
      <SeoHead
        title={`${current.title} | CELESTA BD`}
        description={`${current.title} for CELESTA BD women's luxury fashion store in Bangladesh.`}
        path={current.path}
        structuredData={faqStructuredData}
      />

      <div className="pb-8 border-b border-[#E9E1D5] mb-10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#5E5B55] mb-2">
          {current.subtitle}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#191919]">{current.title}</h1>
      </div>

      <div className="bg-white border border-[#E9E1D5] p-6 sm:p-10 space-y-5 text-sm sm:text-base text-[#5E5B55] leading-relaxed">
        {paragraphs.length === 0 ? (
          <p>Policy content can be customized in the Admin Store Settings.</p>
        ) : (
          paragraphs.map((p, idx) => (
            <p key={idx} className="whitespace-pre-line">
              {p}
            </p>
          ))
        )}
      </div>
    </div>
  );
};

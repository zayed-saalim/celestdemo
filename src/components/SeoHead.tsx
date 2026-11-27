import React, { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description: string;
  path?: string;
  image?: string;
  type?: 'website' | 'product';
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description,
  path,
  image,
  type = 'website',
  noIndex = false,
  structuredData,
}) => {
  useEffect(() => {
    document.title = title;

    const origin = window.location.origin;
    const canonicalPath = path || window.location.pathname;
    const canonicalUrl = `${origin}${canonicalPath}`;
    const resolvedImage = image
      ? image.startsWith('http') || image.startsWith('data:')
        ? image
        : `${origin}${image}`
      : undefined;

    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    setMetaTag('property', 'og:type', type === 'product' ? 'product' : 'website');
    setMetaTag('property', 'og:site_name', 'CELESTA BD');
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    if (resolvedImage) {
      setMetaTag('property', 'og:image', resolvedImage);
      setMetaTag('name', 'twitter:image', resolvedImage);
    }
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);

    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    const existingScripts = document.querySelectorAll('script[data-celesta-ld="true"]');
    existingScripts.forEach((s) => s.remove());

    if (structuredData) {
      const items = Array.isArray(structuredData) ? structuredData : [structuredData];
      items.forEach((item) => {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-celesta-ld', 'true');
        script.textContent = JSON.stringify(item);
        document.head.appendChild(script);
      });
    }

    return () => {
      document.querySelectorAll('script[data-celesta-ld="true"]').forEach((s) => s.remove());
    };
  }, [title, description, path, image, type, noIndex, structuredData]);

  return null;
};

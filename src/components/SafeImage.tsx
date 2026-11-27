import React, { useState } from 'react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#E9E1D5]/60 text-[#5E5B55] p-6 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'CELESTA BD'}
      >
        <span className="font-serif text-lg tracking-wide text-[#191919]">CELESTA</span>
        {fallbackTitle ? (
          <span className="text-xs mt-1 text-[#5E5B55] max-w-[18ch] truncate">{fallbackTitle}</span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...rest}
    />
  );
};

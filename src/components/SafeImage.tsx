import React, { useState, useEffect } from 'react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackLabel?: string;
}

/**
 * Normalizes any stale /src/assets/images/ paths (e.g. from cached localStorage)
 * to the hosted /assets/images/ public directory.
 */
export function normalizeImageUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/images/')) {
    return url.replace('/src/assets/images/', '/assets/images/');
  }
  return url;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackLabel,
  className = '',
  ...rest
}) => {
  const normalizedSrc = normalizeImageUrl(src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [normalizedSrc]);

  if (hasError || !normalizedSrc) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-[#070b09] border border-[#1a2821] text-[#8ca89a] p-4 overflow-hidden select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 35%, rgba(64, 145, 108, 0.28), transparent 65%)',
          }}
        />
        <svg
          viewBox="0 0 64 64"
          className="w-10 h-10 mb-2 text-[#40916c] opacity-80 relative z-10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
        >
          <path d="M20 14 L26 10 H38 L44 14 L54 22 L48 30 L44 27 V52 H20 V27 L16 30 L10 22 Z" />
          <path d="M26 10 C27 15 37 15 38 10" />
        </svg>
        <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-center text-[#b7cbc0] line-clamp-2 relative z-10">
          {fallbackLabel || alt}
        </span>
        <span className="font-mono text-[8px] uppercase tracking-widest text-[#40916c] mt-1 relative z-10">
          KALMA ARCHIVE SPEC
        </span>
      </div>
    );
  }

  return (
    <img
      src={normalizedSrc}
      alt={alt}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      {...rest}
    />
  );
};

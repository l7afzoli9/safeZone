import React from 'react';

interface AminLogoProps {
  className?: string;
  size?: number;
  variant?: 'badge' | 'mark' | 'prism';
}

export const AminLogo: React.FC<AminLogoProps> = ({
  className = '',
  size = 36,
  variant = 'badge',
}) => {
  if (variant === 'prism') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={className}
      >
        <defs>
          <linearGradient id="aminPrismGrad" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A5F3FC" />
            <stop offset="50%" stopColor="#C4B5FD" />
            <stop offset="100%" stopColor="#7C6BFF" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <path
          d="M32 10L50 15.5V31.5C50 43.2 42.2 51.8 32 56C25.2 53.2 19.6 48.1 16.5 41.5L20.8 39.2C23.2 44.3 27.2 48.1 32 50.3C39.2 47 44.5 40.1 44.5 31.5V19.6L32 15.8L19.5 19.6V31.5C19.5 33.4 19.8 35.2 20.3 36.9L15.4 39.5C14.5 37 14 34.3 14 31.5V15.5L32 10Z"
          fill="url(#aminPrismGrad)"
        />
        <path
          d="M32 21L43.5 39.2L39.1 41.8L32 30.2L21.5 46.8L17.4 43.8L32 21Z"
          fill="url(#aminPrismGrad)"
        />
        <path
          d="M32 34.5L37.5 43.5L32 40.4L26.5 43.5L32 34.5Z"
          fill="url(#aminPrismGrad)"
        />
      </svg>
    );
  }

  const svgMark = (
    <svg
      width={variant === 'badge' ? Math.round(size * 0.62) : size}
      height={variant === 'badge' ? Math.round(size * 0.62) : size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 10L50 15.5V31.5C50 43.2 42.2 51.8 32 56C25.2 53.2 19.6 48.1 16.5 41.5L20.8 39.2C23.2 44.3 27.2 48.1 32 50.3C39.2 47 44.5 40.1 44.5 31.5V19.6L32 15.8L19.5 19.6V31.5C19.5 33.4 19.8 35.2 20.3 36.9L15.4 39.5C14.5 37 14 34.3 14 31.5V15.5L32 10Z"
        fill="currentColor"
      />
      <path
        d="M32 21L43.5 39.2L39.1 41.8L32 30.2L21.5 46.8L17.4 43.8L32 21Z"
        fill="currentColor"
      />
      <path
        d="M32 34.5L37.5 43.5L32 40.4L26.5 43.5L32 34.5Z"
        fill="currentColor"
      />
    </svg>
  );

  if (variant === 'mark') {
    return <span className={className}>{svgMark}</span>;
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-[11px] text-white shadow-xs ${className}`}
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg, #1E1478 0%, #4C1D95 55%, #7C3AED 100%)',
      }}
    >
      {svgMark}
    </span>
  );
};

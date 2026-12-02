import React from 'react';

const S = ({ children, className = 'w-5 h-5', ...rest }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{children}</svg>
);

export const Plane = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
  </svg>
);
export const Info = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></S>;
export const External = (p) => <S {...p}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></S>;
export const Chevron = (p) => <S {...p}><path d="M9 6l6 6-6 6" /></S>;
export const Close = (p) => <S {...p}><path d="M6 6l12 12M18 6L6 18" /></S>;
export const Send = (p) => <S {...p}><path d="M4 12l16-8-6 16-2-7-8-1z" /></S>;
export const Check = (p) => <S {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></S>;
export const Account = (p) => <S {...p}><rect x="5" y="3" width="14" height="18" rx="1.5" /><circle cx="12" cy="10" r="2.6" /><path d="M8 17c.8-2 2.2-3 4-3s3.2 1 4 3" /></S>;
export const Star = (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z" /></S>;
export const Globe = (p) => <S {...p}><circle cx="12" cy="12" r="5" /><path d="M7 12h10M12 7c1.5 1.4 1.5 8.6 0 10M12 7c-1.5 1.4-1.5 8.6 0 10" /><path d="M4 8a9 9 0 0114-3M20 16a9 9 0 01-14 3" /></S>;
export const Tag = (p) => <S {...p}><path d="M3 12l9-9h7v7l-9 9z" /><circle cx="15.5" cy="8.5" r="1.3" /></S>;
export const Gear = (p) => <S {...p}><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M4.2 6.2l2.1 2.1M17.7 15.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 17.8l2.1-2.1M17.7 8.3l2.1-2.1" /></S>;
export const Suitcase = (p) => <S {...p}><rect x="4" y="7" width="16" height="12" rx="1.5" /><path d="M9 7V5h6v2M4 12h16" /></S>;
export const Bed = (p) => <S {...p}><path d="M3 18V7M21 18v-5a3 3 0 00-3-3h-7v6M3 15h18" /><circle cx="7" cy="12" r="1.6" /></S>;
export const Seat = (p) => <S {...p}><path d="M7 4v9a2 2 0 002 2h7l2 5M7 13h9" /><path d="M5 20h5" /></S>;
export const Sparkle = (p) => <S {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" /></S>;
export const Heart = ({ filled, className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
    <path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />
  </svg>
);

// AA flight symbol, simplified, for tier badges.
export const Flightsymbol = ({ className = 'w-6 h-6', tone = '#2c5dbf' }) => (
  <svg className={className} viewBox="0 0 40 40" aria-hidden="true">
    <circle cx="20" cy="20" r="20" fill={tone} />
    <path d="M12 11l11 18 3-2-8-16z" fill="#fff" />
    <path d="M22 21l7 5-2 2-7-5z" fill="#fff" opacity=".85" />
  </svg>
);

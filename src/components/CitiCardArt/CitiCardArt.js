import React from 'react';

// Citi® / AAdvantage® Platinum Select® card face, drawn in SVG so the cardholder name is personalized.
// Proportions follow the ISO card (1.586:1). Decorative; pass a label when it stands alone.
const TOPO = [
  'M-10 40 C 40 20, 80 70, 140 45 S 240 10, 330 50',
  'M-10 62 C 50 42, 90 92, 150 66 S 250 32, 330 74',
  'M-10 86 C 30 70, 100 118, 160 90 S 260 58, 330 100',
  'M-10 112 C 40 96, 110 144, 170 116 S 250 86, 330 126',
  'M-10 138 C 60 120, 120 170, 180 140 S 270 112, 330 150',
  'M-10 164 C 50 150, 130 196, 190 166 S 280 140, 330 176',
  'M60 210 C 90 170, 150 190, 200 150 S 300 140, 330 110',
  'M120 210 C 150 180, 210 200, 250 160 S 310 150, 330 140',
  'M200 -10 C 210 30, 260 40, 270 80 S 320 120, 330 130',
  'M240 -10 C 250 20, 290 30, 300 60 S 330 90, 335 100',
];

const CitiCardArt = ({ name = 'MAYA TORRES', className = '', label }) => {
  const [first, ...rest] = name.toUpperCase().split(' ');
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 320 202"
      className={`block ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9cdd1" />
          <stop offset=".45" stopColor="#9fa5ab" />
          <stop offset="1" stopColor="#7c838a" />
        </linearGradient>
        <linearGradient id={`sheen${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset=".3" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".7" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`chip${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2f2f0" />
          <stop offset="1" stopColor="#a9adb0" />
        </linearGradient>
        <clipPath id={`clip${uid}`}><rect width="320" height="202" rx="13" /></clipPath>
      </defs>
      <g clipPath={`url(#clip${uid})`}>
        <rect width="320" height="202" fill={`url(#bg${uid})`} />
        <g fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1">
          {TOPO.map((d) => <path key={d} d={d} />)}
        </g>
        <rect width="320" height="202" fill={`url(#sheen${uid})`} />
        {/* Red edge, as on the Platinum Select face */}
        <rect x="314" width="6" height="202" fill="#c30019" />

        {/* citi wordmark with arc */}
        <path d="M22 26 Q 38 12 56 24" fill="none" stroke="#d6001c" strokeWidth="3.2" strokeLinecap="round" />
        <text x="18" y="46" fontFamily="Arial, Helvetica, sans-serif" fontSize="25" fontWeight="700" fill="#fff" letterSpacing="-.5">citi</text>

        {/* American Airlines AAdvantage + flight symbol */}
        <text x="232" y="22" fontFamily="Arial, Helvetica, sans-serif" fontSize="7" fill="#fff" textAnchor="end">American Airlines</text>
        <text x="258" y="44" fontFamily="'Source Sans 3', Arial, sans-serif" fontSize="22" fill="#fff" textAnchor="end" letterSpacing="-.3">AAdvantage</text>
        <g transform="translate(264 16)">
          <path d="M0 0 L10 0 L22 20 L16 22 Z" fill="#0a7bd6" />
          <path d="M14 23 L24 21 L30 32 L22 33 Z" fill="#d6001c" />
          <path d="M14 23 L20 22 L22 26 Z" fill="#e8ecef" />
        </g>

        {/* chip + contactless */}
        <rect x="26" y="70" width="34" height="27" rx="4" fill={`url(#chip${uid})`} stroke="#8b9095" strokeWidth=".6" />
        <path d="M26 83.5h34M43 70v27M34 70v8M52 89v8" stroke="#8b9095" strokeWidth=".6" />
        <g fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <path d="M70 76 q4 7.5 0 15" /><path d="M76 72 q6 11.5 0 23" /><path d="M82 68 q8 15.5 0 31" />
        </g>

        {/* name */}
        <text x="118" y="114" fontFamily="Arial, Helvetica, sans-serif" fontSize="12" fontWeight="700" fill="#fff" letterSpacing=".6">{first}</text>
        <text x="118" y="130" fontFamily="Arial, Helvetica, sans-serif" fontSize="12" fontWeight="700" fill="#fff" letterSpacing=".6">{rest.join(' ')}</text>
        <text x="118" y="160" fontFamily="Arial, Helvetica, sans-serif" fontSize="8.5" fill="#fff">Platinum Select</text>

        {/* plane silhouettes */}
        <g fill="#fff" opacity=".8">
          <path transform="translate(34 128) scale(.9)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
        </g>
        <g fill="#2b2f33" opacity=".55">
          <path transform="translate(18 166) scale(.75) rotate(-30 12 12)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
        </g>

        {/* mastercard */}
        <circle cx="262" cy="166" r="15" fill="#d9dcdf" opacity=".95" />
        <circle cx="282" cy="166" r="15" fill="#b9bdc1" opacity=".9" />
        <text x="272" y="191" fontFamily="Arial, Helvetica, sans-serif" fontSize="6.5" fill="#fff" textAnchor="middle">mastercard</text>
      </g>
    </svg>
  );
};

export default CitiCardArt;

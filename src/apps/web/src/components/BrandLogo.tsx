type LogoProps = {
  tone?: 'dark' | 'light';
  className?: string;
};

/**
 * LibTrack wordmark recreated from the team's Figma/Stitch brand reference:
 * three book-spine bars (dark, pine, rust) over a shelf rule, paired with the
 * Epilogue wordmark. `tone="light"` adapts the mark for Pine Night surfaces.
 */
export function BrandMark({
  tone = 'dark',
  className = '',
}: LogoProps) {
  const tall = tone === 'dark' ? '#10261F' : '#FFFDF8';
  const mid = tone === 'dark' ? '#173F34' : '#DDEBE2';
  const shelf = tone === 'dark' ? '#12211B' : '#E8EFE9';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      className={`h-7 w-7 shrink-0 ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill={tall} height="22" rx="1.5" width="6" x="2" y="3" />
      <rect fill={mid} height="19" rx="1.5" width="6" x="10" y="6" />
      <rect
        fill="#B44A28"
        height="21"
        rx="1.5"
        transform="rotate(6 18 4)"
        width="6"
        x="18"
        y="4"
      />
      <line
        stroke={shelf}
        strokeLinecap="round"
        strokeWidth="1.5"
        x1="1"
        x2="27"
        y1="26"
        y2="26"
      />
    </svg>
  );
}

export function BrandLogo({
  tone = 'dark',
  className = '',
}: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark tone={tone} />
      <span
        className={`font-section-title text-section-title tracking-tight ${
          tone === 'light' ? 'text-warm-surface' : 'text-pine-night'
        }`}
      >
        LibTrack
      </span>
    </span>
  );
}

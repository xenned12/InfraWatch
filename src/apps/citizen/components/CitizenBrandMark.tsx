interface CitizenBrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

export function CitizenBrandMark({ size = 'md' }: CitizenBrandMarkProps) {
  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${dimensions} shrink-0`}
    >
      <rect width="64" height="64" rx="14" fill="#0F294A" />
      <path
        d="M32 10L50 17V32C50 43.5 42.5 52 32 55.5C21.5 52 14 43.5 14 32V17L32 10Z"
        fill="#173863"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M32 15.5L45 20.5V31.5C45 40.2 39.5 46.8 32 50C24.5 46.8 19 40.2 19 31.5V20.5L32 15.5Z"
        fill="#0F294A"
      />
      <path d="M29.5 21H34.5L38 43H26L29.5 21Z" fill="#D97706" />
      <rect x="31.1" y="23.5" width="1.8" height="4.5" rx="0.6" fill="#FFFFFF" />
      <rect x="31.1" y="30" width="1.8" height="5" rx="0.6" fill="#FFFFFF" />
      <rect x="31.1" y="37" width="1.8" height="4.2" rx="0.6" fill="#FFFFFF" />
    </svg>
  );
}

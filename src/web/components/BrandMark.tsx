interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 18, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12.9 4.2A6.5 6.5 0 1 0 12.9 15.8A5.15 5.15 0 1 1 12.9 4.2Z" fill="currentColor" />
    </svg>
  );
}

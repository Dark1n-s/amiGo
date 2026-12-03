import logoUrl from '../logo.png';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  decorative?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-12 w-12',
  lg: 'h-20 w-20',
};

export function BrandLogo({
  size = 'md',
  className = '',
  decorative = false,
}: BrandLogoProps) {
  return (
    <img
      src={logoUrl}
      alt={decorative ? '' : 'amiGo'}
      aria-hidden={decorative || undefined}
      className={`${SIZE_CLASSES[size]} shrink-0 object-contain select-none ${className}`}
    />
  );
}

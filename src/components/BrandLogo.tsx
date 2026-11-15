import logoImg from '../src/logo.png';

interface BrandLogoProps {
  size?: 'md' | 'lg' | 'hero';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  md: 'w-12 h-12',
  lg: 'w-24 h-24 sm:w-28 sm:h-28',
  hero: 'w-32 h-32 sm:w-40 sm:h-40',
};

export function BrandLogo({ size = 'hero', className = '' }: BrandLogoProps) {
  return (
    <img
      src={logoImg}
      alt="amiGo"
      className={`${SIZE_CLASSES[size]} object-contain select-none drop-shadow-[0_14px_30px_rgba(216,185,138,0.22)] ${className}`}
    />
  );
}
import { cn } from '@/lib/utils';

export type BrandLogoVariant = 'auto' | 'light' | 'dark' | 'icon' | 'symbol';
export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: BrandLogoSize;
  className?: string;
  imgClassName?: string;
  alt?: string;
}

const LOCKUP_HEIGHTS: Record<BrandLogoSize, string> = {
  xs: 'h-5',
  sm: 'h-6',
  md: 'h-7',
  lg: 'h-9',
  xl: 'h-11',
};

const ICON_SIZES: Record<BrandLogoSize, string> = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
  xl: 'h-14 w-14',
};

export function BrandLogo({
  variant = 'auto',
  size = 'md',
  className,
  imgClassName,
  alt = 'Meritex',
}: BrandLogoProps) {
  if (variant === 'icon' || variant === 'symbol') {
    const src =
      variant === 'symbol'
        ? '/brand/meritex-symbol-on-mint.svg'
        : '/brand/meritex-app-icon-mint.svg';

    return (
      <span className={cn('inline-flex items-center justify-center shrink-0 select-none', className)}>
        <img
          src={src}
          alt={alt}
          className={cn(
            ICON_SIZES[size],
            'aspect-square object-contain',
            variant === 'symbol' && 'rounded-lg',
            imgClassName
          )}
          draggable={false}
        />
      </span>
    );
  }

  if (variant === 'light' || variant === 'dark') {
    const src =
      variant === 'dark'
        ? '/brand/meritex-soft-mint-color-on-dark.svg'
        : '/brand/meritex-soft-mint-dark-on-color.svg';

    return (
      <span className={cn('inline-flex items-center shrink-0 select-none', className)}>
        <img
          src={src}
          alt={alt}
          className={cn(LOCKUP_HEIGHTS[size], 'w-auto object-contain', imgClassName)}
          draggable={false}
        />
      </span>
    );
  }

  // variant === 'auto': CSS dark: class switching avoids FOUC and works synchronously with html.dark
  return (
    <span className={cn('inline-flex items-center shrink-0 select-none', className)}>
      <img
        src="/brand/meritex-soft-mint-dark-on-color.svg"
        alt={alt}
        className={cn(LOCKUP_HEIGHTS[size], 'w-auto object-contain dark:hidden', imgClassName)}
        draggable={false}
      />
      <img
        src="/brand/meritex-soft-mint-color-on-dark.svg"
        alt={alt}
        className={cn(LOCKUP_HEIGHTS[size], 'w-auto object-contain hidden dark:block', imgClassName)}
        draggable={false}
      />
    </span>
  );
}

export default BrandLogo;

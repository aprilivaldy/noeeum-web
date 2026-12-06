interface BrandLogoProps {
  /**
   * - 'nav': compact butterfly + "noeeum" wordmark for sticky headers
   * - 'full': full horizontal lockup with "Siap Tampil di Momen Pentingmu" tagline
   * - 'icon': square butterfly + soundwave emblem
   */
  variant?: 'nav' | 'full' | 'icon';
  className?: string;
  animated?: boolean;
}

const SRC_MAP = {
  nav: '/noeeum-logo-nav.png',
  full: '/noeeum-logo.png',
  icon: '/noeeum-icon.png',
} as const;

const ALT_MAP = {
  nav: 'Noeeum',
  full: 'Noeeum — Siap Tampil di Momen Pentingmu',
  icon: 'Logo Noeeum',
} as const;

const DEFAULT_SIZE = {
  nav: 'h-9 w-auto',
  full: 'h-14 sm:h-16 w-auto',
  icon: 'h-12 w-12',
} as const;

export function BrandLogo({
  variant = 'nav',
  className,
  animated = false,
}: BrandLogoProps) {
  return (
    <img
      src={SRC_MAP[variant]}
      alt={ALT_MAP[variant]}
      draggable={false}
      className={`select-none object-contain transition-transform duration-300 ease-out hover:scale-[1.03] ${
        animated ? 'animate-flutter' : ''
      } ${className ?? DEFAULT_SIZE[variant]}`}
    />
  );
}

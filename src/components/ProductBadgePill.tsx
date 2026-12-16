import type { ProductBadge } from '../data/catalog';
import type { Translations } from '../data/translations';

interface ProductBadgePillProps {
  badge?: ProductBadge;
  t: Translations;
  onDarkHeader?: boolean;
  className?: string;
}

export function ProductBadgePill({
  badge,
  t,
  onDarkHeader = false,
  className = '',
}: ProductBadgePillProps) {
  if (!badge) return null;

  const label = badge === 'new' ? t.catalog.badgeNew : t.catalog.badgePopular;

  // WCAG AA+ calm palette: brand green for New, warm dark gold / brass for Popular (never red)
  const toneClasses =
    badge === 'new'
      ? onDarkHeader
        ? 'bg-[#F7F4EC] text-[#1B4332]'
        : 'bg-[#1B4332] text-[#F7F4EC]'
      : onDarkHeader
        ? 'bg-[#E5B85C] text-[#161917]'
        : 'bg-[#7A5410] text-white';

  return (
    <span
      data-testid={`product-badge-${badge}`}
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold leading-none tracking-[0.04em] whitespace-nowrap ${toneClasses} ${className}`}
    >
      {label}
    </span>
  );
}

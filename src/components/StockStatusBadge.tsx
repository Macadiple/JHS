import type { StockStatus } from '../data/catalog';
import type { Translations } from '../data/translations';

interface StockStatusBadgeProps {
  status: StockStatus;
  t: Translations;
  compact?: boolean;
  variant?: 'inline' | 'pill';
}

export function StockStatusBadge({
  status,
  t,
  compact = false,
  variant = 'inline',
}: StockStatusBadgeProps) {
  const label = t.catalog.stockStatuses[status];

  if (variant === 'inline') {
    if (status === 'Call to Confirm') {
      return null;
    }

    let textClasses = 'text-[#1B4332] font-semibold';
    let dotClasses = 'bg-[#1B4332]';

    if (status === 'Out of Stock') {
      textClasses = 'text-[#161917]/60 font-medium';
      dotClasses = 'bg-[#161917]/40';
    } else if (status === 'Low Stock') {
      textClasses = 'text-[#9E1E22] font-semibold';
      dotClasses = 'bg-[#C1292E]/75';
    }

    return (
      <span
        data-testid="stock-status-badge"
        data-stock-status={status}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
          compact ? 'text-[11px]' : 'text-xs'
        } ${textClasses}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClasses}`} aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  let containerClasses =
    'bg-[#1B4332]/10 text-[#1B4332] border-[#1B4332]/25 font-semibold';
  let dotClasses = 'bg-[#1B4332]';

  if (status === 'Out of Stock') {
    containerClasses =
      'bg-[#161917]/8 text-[#161917]/75 border-[#161917]/20 font-semibold';
    dotClasses = 'bg-[#161917]/50';
  } else if (status === 'Low Stock') {
    containerClasses =
      'bg-[#C1292E]/6 text-[#9E1E22] border-[#C1292E]/25 font-semibold';
    dotClasses = 'bg-[#C1292E]/75';
  } else if (status === 'Call to Confirm') {
    containerClasses =
      'bg-[#161917]/6 text-[#161917]/75 border-[#161917]/20 font-semibold';
    dotClasses = 'bg-[#161917]/45';
  }

  return (
    <span
      data-testid="stock-status-badge"
      data-stock-status={status}
      className={`inline-flex items-center gap-1.5 rounded-full border whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${containerClasses}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClasses}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

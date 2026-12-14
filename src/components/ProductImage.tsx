import { useEffect, useMemo, useState } from 'react';
import type { CatalogItem, CategoryName } from '../data/catalog';
import { getProductImageCandidates } from '../data/productImages';

export type ProductImageVariant = 'card' | 'thumb' | 'modal';

interface ProductImageProps {
  item: Pick<CatalogItem, 'id' | 'itemCode' | 'name' | 'category' | 'imageUrl'>;
  variant: ProductImageVariant;
  className?: string;
}

function CategoryFallbackIcon({
  category,
  className,
}: {
  category: CategoryName;
  className: string;
}) {
  switch (category) {
    case 'Locks, Latches & Security Hardware':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M16 21v-5.5a8 8 0 0 1 16 0V21" />
          <rect x="11" y="21" width="26" height="19" rx="3" />
          <circle cx="24" cy="29" r="2.2" />
          <path d="M24 31.2V35" />
        </svg>
      );

    case 'Door, Window & Furniture Fittings':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Minimal architectural butt hinge */}
          <rect x="21.5" y="9" width="5" height="30" rx="2" />
          <path d="M21.5 16h5M21.5 24h5M21.5 32h5" />
          <rect x="10" y="11" width="11.5" height="26" rx="1.5" />
          <rect x="26.5" y="11" width="11.5" height="26" rx="1.5" />
          <circle cx="15.75" cy="17" r="1.4" />
          <circle cx="15.75" cy="31" r="1.4" />
          <circle cx="32.25" cy="17" r="1.4" />
          <circle cx="32.25" cy="31" r="1.4" />
        </svg>
      );

    case 'Adhesives, Sealants, Waterproofing & Finishes':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Minimal sealant cartridge & droplet */}
          <path d="M21 15l3-7 3 7" />
          <rect x="18" y="15" width="12" height="22" rx="2" />
          <path d="M18 21h12M18 32h12" />
          <path d="M20 37h8v3h-8z" />
        </svg>
      );

    case 'Cutting, Grinding & Abrasives':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Minimal abrasive cutting disc */}
          <circle cx="24" cy="24" r="15" />
          <circle cx="24" cy="24" r="8.5" strokeDasharray="3 3" />
          <circle cx="24" cy="24" r="3" />
        </svg>
      );

    case 'Nails, Screws & Wire':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Minimal wood screw & nail */}
          <path d="M14 11h12l-3 4h-6l-3-4z" />
          <path d="M17.5 15v17.5L20 38l2.5-5.5V15" />
          <path d="M16.5 19.5l7-1.5M16.5 24.5l7-1.5M16.5 29.5l7-1.5" />
          <path d="M29 12h7M32.5 12v23l-1.2 2.5" />
        </svg>
      );

    case 'Hand Tools, Welding, Ladders & Plumbing/Misc':
      return (
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          {/* Minimal industrial spanner / wrench */}
          <path d="M31.5 11.5a7 7 0 0 0-8.6 8.6l-10 10a2.8 2.8 0 0 0 4 4l10-10a7 7 0 0 0 8.6-8.6l-3.8 3.8-3.6-1-1-3.6 4.4-3.2z" />
        </svg>
      );
  }
}

export function ProductImage({ item, variant, className = '' }: ProductImageProps) {
  const candidates = useMemo(
    () => getProductImageCandidates(item),
    [item.itemCode, item.name, item.imageUrl],
  );
  const candidatesKey = candidates.join('|');

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  useEffect(() => {
    setCandidateIndex(0);
    setLoadedUrl(null);
  }, [candidatesKey]);

  const activeUrl = candidates[candidateIndex];
  const isPhotoLoaded = Boolean(activeUrl && loadedUrl === activeUrl);

  const frameClasses =
    variant === 'thumb'
      ? 'w-10 h-10 rounded-md border border-[#DDD7C8] shrink-0'
      : variant === 'modal'
        ? 'w-full h-40 sm:h-44 rounded-lg border border-[#DDD7C8]'
        : 'w-full h-44 rounded-lg border border-[#DDD7C8]/90';

  const imgPaddingClasses =
    variant === 'thumb' ? 'p-1' : variant === 'modal' ? 'p-3' : 'p-2.5';

  const iconSizeClasses =
    variant === 'thumb'
      ? 'w-5 h-5'
      : variant === 'modal'
        ? 'w-14 h-14'
        : 'w-14 h-14';

  return (
    <div
      data-testid={`product-media-${variant}`}
      data-image-state={isPhotoLoaded ? 'photo' : 'fallback'}
      className={`relative overflow-hidden flex items-center justify-center select-none transition-colors ${frameClasses} ${
        isPhotoLoaded ? 'bg-white' : 'bg-[#F7F4EC]'
      } ${className}`}
    >
      {/* Minimal monochrome category icon on Warm Cream backdrop (visible while loading or when unmapped/errored) */}
      <div
        className={`absolute inset-0 flex items-center justify-center text-[#1B4332]/55 transition-opacity duration-200 ${
          isPhotoLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <CategoryFallbackIcon category={item.category} className={iconSizeClasses} />
      </div>

      {/* Verified Product Photo (Tier 1 Sheet URL -> Tier 2 Built-In Wikimedia Commons Map) */}
      {activeUrl && (
        <img
          key={activeUrl}
          src={activeUrl}
          alt={item.name}
          loading={variant === 'modal' ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedUrl(activeUrl)}
          onError={() => {
            setLoadedUrl(null);
            setCandidateIndex((prev) => prev + 1);
          }}
          className={`relative z-10 w-full h-full object-contain rounded-[4px] ${imgPaddingClasses} transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
            isPhotoLoaded ? 'opacity-100' : 'opacity-0'
          } ${variant === 'card' ? 'group-hover/media:scale-[1.03]' : ''}`}
        />
      )}
    </div>
  );
}

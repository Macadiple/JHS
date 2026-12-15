import { useEffect, useRef, useState } from 'react';
import { Lock, Package } from 'lucide-react';
import type { CatalogItem } from '../data/catalog';
import { getProductImageUrl } from '../data/productImages';

export type ProductImageVariant = 'card' | 'thumb' | 'modal';

interface ProductImageProps {
  item: Pick<CatalogItem, 'id' | 'itemCode' | 'name' | 'category' | 'image' | 'imageUrl'>;
  variant: ProductImageVariant;
  className?: string;
}

export function ProductImage({ item, variant, className = '' }: ProductImageProps) {
  const imageSrc = getProductImageUrl(item);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
    if (
      imageSrc &&
      imgRef.current &&
      imgRef.current.complete &&
      imgRef.current.naturalWidth > 0
    ) {
      setLoadedSrc(imageSrc);
    } else {
      setLoadedSrc(null);
    }
  }, [imageSrc]);

  const shouldRenderImg = Boolean(imageSrc && failedSrc !== imageSrc);
  const isPhotoLoaded = Boolean(shouldRenderImg && loadedSrc === imageSrc);

  const isLockItem =
    item.category === 'Locks, Latches & Security Hardware' ||
    /\b(lock|padlock|latch)\b/i.test(item.name);

  const frameClasses =
    variant === 'thumb'
      ? 'w-10 h-10 rounded-md border border-[#DDD7C8] shrink-0'
      : variant === 'modal'
        ? 'w-full aspect-[16/9] max-h-48 rounded-lg border border-[#DDD7C8]'
        : 'w-full aspect-[4/3] rounded-lg border border-[#DDD7C8]/90';

  const imgDimensions =
    variant === 'thumb'
      ? { width: 40, height: 40 }
      : variant === 'modal'
        ? { width: 640, height: 360 }
        : { width: 400, height: 300 };

  const imgPaddingClasses =
    variant === 'thumb' ? 'p-1' : variant === 'modal' ? 'p-3' : 'p-2.5';

  return (
    <div
      data-testid={`product-media-${variant}`}
      data-image-state={isPhotoLoaded ? 'photo' : 'placeholder'}
      className={`relative overflow-hidden flex items-center justify-center select-none transition-colors ${frameClasses} ${
        isPhotoLoaded ? 'bg-white' : 'bg-[#EFECE2]'
      } ${className}`}
    >
      {/* Clean neutral placeholder: simple lock or box icon + product name */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center text-center px-4 gap-2 transition-opacity duration-200 ${
          isPhotoLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {isLockItem ? (
          <Lock
            className={
              variant === 'thumb'
                ? 'w-4 h-4 text-[#161917]/45'
                : 'w-7 h-7 text-[#1B4332]/55 stroke-[1.75]'
            }
            aria-hidden="true"
          />
        ) : (
          <Package
            className={
              variant === 'thumb'
                ? 'w-4 h-4 text-[#161917]/45'
                : 'w-7 h-7 text-[#1B4332]/55 stroke-[1.75]'
            }
            aria-hidden="true"
          />
        )}
        {variant !== 'thumb' && (
          <span className="text-xs font-medium text-[#161917]/65 leading-snug line-clamp-2 max-w-[220px]">
            {item.name}
          </span>
        )}
      </div>

      {/* Product photo from Google Sheet Image URL or local /products/ path */}
      {shouldRenderImg && imageSrc && (
        <img
          ref={imgRef}
          key={imageSrc}
          src={imageSrc}
          alt={item.name}
          width={imgDimensions.width}
          height={imgDimensions.height}
          loading={variant === 'modal' ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoadedSrc(imageSrc)}
          onError={() => {
            setLoadedSrc(null);
            setFailedSrc(imageSrc);
          }}
          className={`relative z-10 w-full h-full object-contain rounded-[4px] ${imgPaddingClasses} transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
            isPhotoLoaded ? 'opacity-100' : 'opacity-0'
          } ${variant === 'card' ? 'group-hover/media:scale-[1.03]' : ''}`}
        />
      )}
    </div>
  );
}

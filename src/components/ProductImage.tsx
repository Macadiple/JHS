import { useEffect, useRef, useState } from 'react';
import type { CatalogItem } from '../data/catalog';
import { getProductImageUrl } from '../data/productImages';

export type ProductImageVariant = 'card' | 'thumb' | 'modal';

interface ProductImageProps {
  item: Pick<CatalogItem, 'id' | 'itemCode' | 'name' | 'category' | 'image' | 'imageUrl'>;
  variant: ProductImageVariant;
  className?: string;
  onImageError?: (failedUrl: string) => void;
}

export function ProductImage({
  item,
  variant,
  className = '',
  onImageError,
}: ProductImageProps) {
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

  if (!imageSrc || failedSrc === imageSrc) {
    return null;
  }

  const isPhotoLoaded = loadedSrc === imageSrc;

  const frameClasses =
    variant === 'thumb'
      ? 'w-10 h-10 rounded-md border border-[#DDD7C8] shrink-0'
      : variant === 'modal'
        ? 'w-full max-w-[360px] mx-auto aspect-[4/3] rounded-lg border border-[#DDD7C8]'
        : 'w-full aspect-[4/3] rounded-lg border border-[#DDD7C8]/90';

  const imgDimensions =
    variant === 'thumb'
      ? { width: 40, height: 40 }
      : { width: 400, height: 300 };

  const imgPaddingClasses =
    variant === 'thumb' ? 'p-1' : variant === 'modal' ? 'p-3' : 'p-2.5';

  return (
    <div
      data-testid={`product-media-${variant}`}
      data-image-state={isPhotoLoaded ? 'photo' : 'loading'}
      className={`relative overflow-hidden flex items-center justify-center select-none bg-white ${frameClasses} ${className}`}
    >
      <img
        ref={imgRef}
        key={imageSrc}
        src={imageSrc}
        alt={item.name}
        width={imgDimensions.width}
        height={imgDimensions.height}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoadedSrc(imageSrc)}
        onError={() => {
          setLoadedSrc(null);
          setFailedSrc(imageSrc);
          onImageError?.(imageSrc);
        }}
        className={`relative z-10 w-full h-full object-contain rounded-[4px] ${imgPaddingClasses} transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
          isPhotoLoaded ? 'opacity-100' : 'opacity-0'
        } ${variant === 'card' ? 'group-hover/media:scale-[1.03]' : ''}`}
      />
    </div>
  );
}

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { X } from 'lucide-react';
import { FEATURED_BRAND_LOGOS, type BrandLogoItem } from '../data/brandLogos';
import type { BrandFilter } from '../data/catalog';
import type { Translations } from '../data/translations';
import {
  applyMarqueeDragDelta,
  shouldSuppressMarqueeClick,
  wrapMarqueeOffset,
} from '../utils/marqueeLogic';

interface BrandLogoMarqueeProps {
  t: Translations;
  selectedBrand: BrandFilter;
  onSelectBrand: (brand: BrandFilter) => void;
}

const AUTO_SCROLL_PX_PER_SEC = 58;
const MAX_RELEASE_VELOCITY = 1800;

export function BrandLogoMarquee({
  t,
  selectedBrand,
  onSelectBrand,
}: BrandLogoMarqueeProps) {
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});
  const [isDragging, setIsDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const primaryGroupRef = useRef<HTMLDivElement | null>(null);

  const offsetRef = useRef(0);
  const loopWidthRef = useRef(0);
  const velocityRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const pointerDownRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastXRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const totalDragRef = useRef(0);
  const isDraggingRef = useRef(false);
  const suppressNextClickRef = useRef(false);

  const applyTransform = () => {
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
    }
  };

  useEffect(() => {
    const primaryEl = primaryGroupRef.current;
    if (!primaryEl) return;

    const measure = () => {
      const width = primaryEl.offsetWidth;
      if (width > 0) {
        loopWidthRef.current = width;
        offsetRef.current = wrapMarqueeOffset(offsetRef.current, width);
        applyTransform();
      }
    };

    measure();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(primaryEl);
    } else {
      window.addEventListener('resize', measure);
    }

    const motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const syncMotion = () => {
      reducedMotionRef.current = Boolean(motionQuery?.matches);
    };
    syncMotion();
    motionQuery?.addEventListener?.('change', syncMotion);

    let rafId = 0;
    let lastFrameTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      const loopWidth = loopWidthRef.current;
      if (loopWidth > 0 && !pointerDownRef.current) {
        if (Math.abs(velocityRef.current) > 8) {
          offsetRef.current = applyMarqueeDragDelta(
            offsetRef.current,
            velocityRef.current * dt,
            loopWidth,
          );
          velocityRef.current *= Math.pow(0.06, dt);
          if (Math.abs(velocityRef.current) <= 8) {
            velocityRef.current = 0;
          }
          applyTransform();
        } else if (
          !isHoveredRef.current &&
          !isFocusedRef.current &&
          !reducedMotionRef.current
        ) {
          offsetRef.current = wrapMarqueeOffset(
            offsetRef.current + AUTO_SCROLL_PX_PER_SEC * dt,
            loopWidth,
          );
          applyTransform();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', measure);
      motionQuery?.removeEventListener?.('change', syncMotion);
    };
  }, []);

  // Support horizontal trackpad swipe and Shift + mouse wheel scrolling
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (e: WheelEvent) => {
      const loopWidth = loopWidthRef.current;
      if (loopWidth <= 0) return;

      const isHorizontalSwipe = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const isShiftScroll = e.shiftKey && Math.abs(e.deltaY) > 0;
      if (!isHorizontalSwipe && !isShiftScroll) return;

      e.preventDefault();
      velocityRef.current = 0;
      const delta = Math.abs(e.deltaX) >= Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      offsetRef.current = wrapMarqueeOffset(offsetRef.current + delta, loopWidth);
      applyTransform();
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewport.removeEventListener('wheel', handleWheel);
    };
  }, []);

  // Global pointer tracking while dragging so dragging smoothly continues even if cursor leaves strip
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!pointerDownRef.current) return;
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }

      const now = performance.now();
      const dx = e.clientX - lastXRef.current;
      const dtSec = Math.max((now - lastMoveTimeRef.current) / 1000, 0.004);

      totalDragRef.current += Math.abs(dx);
      lastXRef.current = e.clientX;
      lastMoveTimeRef.current = now;

      if (!isDraggingRef.current && shouldSuppressMarqueeClick(totalDragRef.current)) {
        isDraggingRef.current = true;
        suppressNextClickRef.current = true;
        setIsDragging(true);
      }

      if (isDraggingRef.current && loopWidthRef.current > 0) {
        offsetRef.current = applyMarqueeDragDelta(
          offsetRef.current,
          dx,
          loopWidthRef.current,
        );
        const instantVelocity = Math.max(
          -MAX_RELEASE_VELOCITY,
          Math.min(MAX_RELEASE_VELOCITY, dx / dtSec),
        );
        velocityRef.current = velocityRef.current * 0.55 + instantVelocity * 0.45;
        applyTransform();
      }
    };

    const handlePointerEnd = (e: PointerEvent) => {
      if (!pointerDownRef.current) return;
      if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
        return;
      }

      pointerDownRef.current = false;
      activePointerIdRef.current = null;

      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        setIsDragging(false);
        // If pointer paused before release, clear residual velocity
        if (performance.now() - lastMoveTimeRef.current > 80) {
          velocityRef.current = 0;
        }
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 0);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
    };
  }, []);

  if (FEATURED_BRAND_LOGOS.length === 0) {
    return null;
  }

  // Repeat logos inside each half-track so even ultrawide viewports (1440px+)
  // stay completely filled with zero gap during seamless looping in both directions.
  const repeatCount =
    FEATURED_BRAND_LOGOS.length <= 4
      ? 3
      : FEATURED_BRAND_LOGOS.length <= 8
        ? 2
        : 1;

  const halfTrackItems: BrandLogoItem[] = [];
  for (let i = 0; i < repeatCount; i += 1) {
    halfTrackItems.push(...FEATURED_BRAND_LOGOS);
  }

  const isFeaturedActive = FEATURED_BRAND_LOGOS.some(
    (item) => item.filterKey.toLowerCase() === selectedBrand.toLowerCase(),
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerDownRef.current = true;
    activePointerIdRef.current = e.pointerId;
    lastXRef.current = e.clientX;
    lastMoveTimeRef.current = performance.now();
    totalDragRef.current = 0;
    velocityRef.current = 0;
    suppressNextClickRef.current = false;
  };

  const handleClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressNextClickRef.current = false;
    }
  };

  const renderTile = (item: BrandLogoItem, key: string, isDuplicate: boolean) => {
    const isActive = selectedBrand.toLowerCase() === item.filterKey.toLowerCase();
    const hasError = Boolean(failedLogos[item.logo]);

    return (
      <button
        key={key}
        type="button"
        tabIndex={isDuplicate ? -1 : 0}
        data-testid={
          isDuplicate
            ? undefined
            : `brand-marquee-btn-${item.filterKey.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        }
        aria-pressed={isActive}
        aria-label={`${item.name} — ${t.brands.heading}`}
        onClick={() => onSelectBrand(isActive ? 'All Brands' : item.filterKey)}
        className={`group shrink-0 w-40 sm:w-48 h-20 sm:h-24 bg-white rounded-xl px-3.5 py-2.5 flex items-center justify-center overflow-hidden border transition-all duration-200 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${
          isActive
            ? 'border-[#1B4332] ring-2 ring-[#1B4332]/20 shadow-md -translate-y-0.5'
            : 'border-[#DDD7C8] hover:border-[#1B4332]/65 hover:shadow-md hover:-translate-y-0.5'
        }`}
      >
        {hasError ? (
          <span className="font-slab font-bold text-sm sm:text-base text-[#161917] tracking-tight text-center">
            {item.name}
          </span>
        ) : (
          <span className="w-full h-full flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.04]">
            <img
              src={item.logo}
              alt={item.name}
              width={160}
              height={72}
              loading="eager"
              decoding="async"
              draggable={false}
              style={{ transform: `scale(${item.scale ?? 1})` }}
              onError={() =>
                setFailedLogos((prev) => ({
                  ...prev,
                  [item.logo]: true,
                }))
              }
              className="max-h-full max-w-full w-auto h-auto object-contain mix-blend-multiply"
            />
          </span>
        )}
      </button>
    );
  };

  return (
    <section
      aria-label={t.brands.heading}
      data-testid="brand-logo-marquee"
      className="no-print bg-[#F7F4EC] border-b border-[#DDD7C8]/80 pt-8 pb-7 sm:pt-10 sm:pb-9"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 mb-5">
          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
            <h2 className="font-slab font-bold text-[26px] sm:text-[30px] text-[#161917] tracking-tight">
              {t.brands.heading}
            </h2>
            <span className="text-xs sm:text-sm text-[#161917]/60">
              {t.brands.marqueeHint}
            </span>
          </div>

          {isFeaturedActive && (
            <button
              type="button"
              onClick={() => onSelectBrand('All Brands')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C1292E] hover:text-[#9E1E22] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {t.brands.activeFilterPrefix} {selectedBrand}
              </span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="underline underline-offset-2">{t.brands.clearFilter}</span>
            </button>
          )}
        </div>

        {/* Interactive Infinite Marquee Viewport: Drag Left/Right with Cursor or Touch */}
        <div
          ref={viewportRef}
          data-testid="brand-marquee-viewport"
          onPointerDown={handlePointerDown}
          onClickCapture={handleClickCapture}
          onDragStart={(e) => e.preventDefault()}
          onMouseEnter={() => {
            isHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveredRef.current = false;
          }}
          onFocusCapture={() => {
            isFocusedRef.current = true;
          }}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              isFocusedRef.current = false;
            }
          }}
          className={`relative overflow-hidden py-1.5 -my-1.5 select-none touch-pan-y ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-16 z-10 bg-gradient-to-r from-[#F7F4EC] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-16 z-10 bg-gradient-to-l from-[#F7F4EC] to-transparent"
          />

          <div
            ref={trackRef}
            data-testid="brand-marquee-track"
            className="flex w-max items-center will-change-transform"
          >
            <div
              ref={primaryGroupRef}
              className="flex items-center gap-3.5 sm:gap-5 pr-3.5 sm:pr-5"
            >
              {halfTrackItems.map((item, idx) =>
                renderTile(
                  item,
                  `primary-${item.filterKey}-${idx}`,
                  idx >= FEATURED_BRAND_LOGOS.length,
                ),
              )}
            </div>
            <div
              aria-hidden="true"
              className="flex items-center gap-3.5 sm:gap-5 pr-3.5 sm:pr-5"
            >
              {halfTrackItems.map((item, idx) =>
                renderTile(item, `clone-${item.filterKey}-${idx}`, true),
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { VERIFIED_CLIENTS } from '../data/catalog';
import type { Translations } from '../data/translations';

interface ClientPlaquesProps {
  t: Translations;
}

export function ClientPlaques({ t }: ClientPlaquesProps) {
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  return (
    <section
      id="clients"
      data-testid="clients-section"
      className="cv-auto scroll-mt-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 border-t border-[#DDD7C8]"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
        <h2 className="font-slab font-bold text-[22px] sm:text-[28px] text-[#161917] tracking-tight">
          {t.clients.heading}
        </h2>
        <p className="text-xs sm:text-sm text-[#161917]/65 max-w-xl">
          {t.clients.subtext}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-3.5 sm:gap-5">
        {VERIFIED_CLIENTS.map((client) => {
          const logoFailed = Boolean(failedLogos[client.id]);
          return (
            <div
              key={client.id}
              data-testid="client-logo-item"
              className="group w-[calc((100%-0.875rem)/2)] sm:w-[calc((100%-1.25rem)/2)] md:w-[calc((100%-3.75rem)/4)] bg-white/80 hover:bg-white border border-[#DDD7C8]/85 hover:border-[#1B4332]/45 rounded-lg px-4 py-3.5 flex flex-col items-center justify-center text-center transition-colors duration-200"
            >
              <div className="h-12 w-full flex items-center justify-center overflow-hidden">
                {!logoFailed ? (
                  <img
                    src={client.logo}
                    alt={client.name}
                    width={140}
                    height={48}
                    loading="lazy"
                    decoding="async"
                    onError={() =>
                      setFailedLogos((prev) =>
                        prev[client.id] ? prev : { ...prev, [client.id]: true },
                      )
                    }
                    className={`${
                      client.compactLogo
                        ? 'max-h-8 max-w-[128px]'
                        : 'max-h-11 max-w-[140px]'
                    } w-auto h-auto object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.03]`}
                  />
                ) : (
                  <span className="font-slab font-bold text-sm tracking-wide text-[#1B4332]">
                    {client.monogram}
                  </span>
                )}
              </div>

              <p className="mt-2.5 text-xs font-semibold text-[#161917]/85 leading-snug">
                {client.name}
              </p>
              <p className="hidden sm:block mt-0.5 text-[10px] font-medium text-[#1B4332]/85 opacity-0 group-hover:opacity-100 transition-opacity duration-200 leading-tight">
                {client.sector}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

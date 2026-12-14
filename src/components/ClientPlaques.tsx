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
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-18 pb-12"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1B4332]">
            {t.clients.eyebrow}
          </p>
          <h2 className="font-slab font-bold text-2xl sm:text-3xl text-[#161917] mt-1.5 tracking-tight">
            {t.clients.heading}
          </h2>
          <p className="text-sm text-[#161917]/70 mt-1.5 max-w-2xl">
            {t.clients.subtext}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {VERIFIED_CLIENTS.map((client) => {
          const logoFailed = Boolean(failedLogos[client.id]);
          return (
            <article
              key={client.id}
              className="group bg-white border border-[#DDD7C8] rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-[#1B4332]/60"
            >
              <div>
                {/* Plaque Top Header */}
                <div className="flex items-center justify-between gap-2 mb-3.5 min-h-[26px]">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161917]/45 tabular-nums">
                    {t.clients.recordPrefix} {client.index}
                  </span>
                </div>

                {/* Crisp White h-20 Logo Showcase Container */}
                <div className="h-20 w-full bg-white border border-[#DDD7C8]/90 rounded-lg flex items-center justify-center p-3 mb-4 overflow-hidden">
                  {!logoFailed ? (
                    <img
                      src={client.logo}
                      alt={client.name}
                      onError={() =>
                        setFailedLogos((prev) =>
                          prev[client.id] ? prev : { ...prev, [client.id]: true },
                        )
                      }
                      className="max-h-14 max-w-full object-contain"
                    />
                  ) : (
                    <div
                      aria-label={`${client.name} architectural monogram`}
                      className="flex items-center gap-3"
                    >
                      <div className="w-11 h-11 rounded-md bg-[#F7F4EC] border border-[#DDD7C8] flex items-center justify-center font-slab font-bold text-base tracking-wide text-[#1B4332] shrink-0">
                        {client.monogram}
                      </div>
                      <div className="text-left leading-tight min-w-0">
                        <div className="font-slab font-bold text-sm text-[#161917] tracking-tight truncate">
                          {client.monogram === client.name ? client.legalName : client.name}
                        </div>
                        <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#161917]/50 mt-0.5">
                          Dhaka
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Client Details */}
              <div className="pt-3 border-t border-[#DDD7C8]/75">
                <h3 className="font-slab font-bold text-base text-[#161917] leading-snug">
                  {client.name}
                </h3>
                <p className="text-xs text-[#161917]/65 mt-0.5">{client.legalName}</p>
                <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#1B4332] mt-2">
                  {client.sector}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

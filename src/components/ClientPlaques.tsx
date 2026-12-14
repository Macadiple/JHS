import { useRef, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';
import { VERIFIED_CLIENTS } from '../data/catalog';

import type { Translations } from '../data/translations';

const CUSTOM_LOGO_STORAGE_KEY = 'janata_hardware_client_logos_v1';

interface ClientPlaquesProps {
  t: Translations;
  onNotify: (message: string) => void;
}

function loadSavedLogos(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CUSTOM_LOGO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function ClientPlaques({ t, onNotify }: ClientPlaquesProps) {
  const [customLogos, setCustomLogos] = useState<Record<string, string>>(() =>
    loadSavedLogos(),
  );
  const fileInputsRef = useRef<Record<string, HTMLInputElement | null>>({});

  const hasCustomLogos = Object.keys(customLogos).length > 0;

  const handleFileChange = (clientId: string, clientName: string, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select an image file (PNG, SVG, JPG, or WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const next = { ...customLogos, [clientId]: reader.result };
      setCustomLogos(next);
      try {
        localStorage.setItem(CUSTOM_LOGO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        onNotify('Logo displayed, but browser storage limit was reached.');
        return;
      }
      onNotify(`Updated logo for ${clientName}`);
    };
    reader.readAsDataURL(file);
  };

  const handleResetOne = (clientId: string, clientName: string) => {
    const next = { ...customLogos };
    delete next[clientId];
    setCustomLogos(next);
    try {
      if (Object.keys(next).length === 0) {
        localStorage.removeItem(CUSTOM_LOGO_STORAGE_KEY);
      } else {
        localStorage.setItem(CUSTOM_LOGO_STORAGE_KEY, JSON.stringify(next));
      }
    } catch {
      // ignore storage errors
    }
    onNotify(`Reset logo for ${clientName}`);
  };

  const handleResetAll = () => {
    setCustomLogos({});
    try {
      localStorage.removeItem(CUSTOM_LOGO_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    onNotify('All custom client logos reset to default monograms');
  };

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

        {hasCustomLogos && (
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto text-xs font-semibold text-[#C1292E] hover:underline whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.clients.resetAll}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {VERIFIED_CLIENTS.map((client) => {
          const uploadedLogo = customLogos[client.id];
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

                  <div className="flex items-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => fileInputsRef.current[client.id]?.click()}
                      aria-label={`Upload logo for ${client.name}`}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#1B4332] bg-[#F7F4EC] border border-[#DDD7C8] rounded hover:border-[#1B4332] transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3 h-3" aria-hidden="true" />
                      <span>{uploadedLogo ? t.clients.replaceLogo : t.clients.uploadLogo}</span>
                    </button>
                    {uploadedLogo && (
                      <button
                        type="button"
                        onClick={() => handleResetOne(client.id, client.name)}
                        aria-label={`Reset logo for ${client.name}`}
                        className="inline-flex items-center justify-center p-1 text-[#C1292E] bg-[#F7F4EC] border border-[#DDD7C8] rounded hover:border-[#C1292E] transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                    <input
                      ref={(el) => {
                        fileInputsRef.current[client.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleFileChange(client.id, client.name, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>

                {/* Crisp White h-20 Logo Showcase Container */}
                <div className="h-20 w-full bg-white border border-[#DDD7C8]/90 rounded-lg flex items-center justify-center p-3 mb-4 overflow-hidden">
                  {uploadedLogo ? (
                    <img
                      src={uploadedLogo}
                      alt={`${client.name} logo`}
                      className="max-h-full max-w-full object-contain"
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

import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, HelpCircle, PackagePlus, Sparkles } from 'lucide-react';
import {
  CATALOG_ITEMS,
  PROJECT_BUNDLES,
  SAMPLE_BULK_LIST,
  type CatalogItem,
  type UnitOption,
} from '../data/catalog';
import { parseBulkMaterialList, type BulkMatchRow } from '../utils/catalogLogic';
import type { Translations } from '../data/translations';

interface TradeSectionProps {
  t: Translations;
  catalogItems: CatalogItem[];
  onAddMultipleToQuote: (
    items: Array<{ item: CatalogItem; qty: number; unit: UnitOption }>,
    label: string,
  ) => void;
  onNotify: (message: string) => void;
}

export function TradeSection({
  t,
  catalogItems,
  onAddMultipleToQuote,
  onNotify,
}: TradeSectionProps) {
  const catalogByCode = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    for (const item of CATALOG_ITEMS) {
      map.set(item.itemCode.trim().toUpperCase(), item);
    }
    for (const item of catalogItems) {
      map.set(item.itemCode.trim().toUpperCase(), item);
    }
    return map;
  }, [catalogItems]);

  // Track selected item codes per bundle (all checked by default)
  const [bundleSelections, setBundleSelections] = useState<Record<string, Record<string, boolean>>>(
    () => {
      const initial: Record<string, Record<string, boolean>> = {};
      for (const bundle of PROJECT_BUNDLES) {
        initial[bundle.id] = Object.fromEntries(bundle.itemCodes.map((code) => [code, true]));
      }
      return initial;
    },
  );

  // Bulk material list parser state
  const [rawBulkText, setRawBulkText] = useState('');
  const [parsedRows, setParsedRows] = useState<BulkMatchRow[] | null>(null);

  const toggleBundleItem = (bundleId: string, itemCode: string) => {
    setBundleSelections((prev) => ({
      ...prev,
      [bundleId]: {
        ...prev[bundleId],
        [itemCode]: !prev[bundleId]?.[itemCode],
      },
    }));
  };

  const handleAddBundle = (bundleId: string, bundleTitle: string, itemCodes: string[]) => {
    const selected = itemCodes
      .filter((code) => bundleSelections[bundleId]?.[code])
      .map((code) => catalogByCode.get(code.toUpperCase()))
      .filter((item): item is CatalogItem => Boolean(item));

    if (selected.length === 0) {
      onNotify('Select at least one item in this bundle first.');
      return;
    }

    onAddMultipleToQuote(
      selected.map((item) => ({ item, qty: 1, unit: item.defaultUnit })),
      `${bundleTitle} (${selected.length} ${selected.length === 1 ? 'item' : 'items'})`,
    );
  };

  const handleMatchBulkList = (inputOverride?: string) => {
    const textToParse = inputOverride ?? rawBulkText;
    if (!textToParse.trim()) {
      onNotify('Paste at least one line in the material list box first.');
      return;
    }
    const rows = parseBulkMaterialList(textToParse, catalogItems);
    setParsedRows(rows);
  };

  const handleLoadSample = () => {
    setRawBulkText(SAMPLE_BULK_LIST);
    handleMatchBulkList(SAMPLE_BULK_LIST);
  };

  const handleClearBulk = () => {
    setRawBulkText('');
    setParsedRows(null);
  };

  const toggleParsedRow = (lineId: string) => {
    setParsedRows((prev) =>
      prev
        ? prev.map((row) =>
            row.lineId === lineId && row.matchedItem
              ? { ...row, selected: !row.selected }
              : row,
          )
        : prev,
    );
  };

  const selectedMatchedRows = (parsedRows ?? []).filter(
    (row) => row.selected && row.matchedItem !== null,
  );
  const totalMatchedCount = (parsedRows ?? []).filter((row) => row.matchedItem !== null).length;

  const handleAddSelectedMatches = () => {
    if (selectedMatchedRows.length === 0) {
      onNotify('Select at least one matched stock item to add.');
      return;
    }

    onAddMultipleToQuote(
      selectedMatchedRows.map((row) => ({
        item: row.matchedItem!,
        qty: row.qty,
        unit: row.matchedItem!.defaultUnit,
      })),
      `${selectedMatchedRows.length} matched bulk ${selectedMatchedRows.length === 1 ? 'item' : 'items'}`,
    );
  };

  return (
    <section id="trade" className="bg-[#161917] text-[#F7F4EC] py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Part 1: Common Project Bundles */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E35D61]">
                {t.trade.kitsEyebrow}
              </p>
              <h2 className="font-slab font-bold text-2xl sm:text-3xl text-white mt-1.5 tracking-tight">
                {t.trade.kitsHeading}
              </h2>
            </div>
            <p className="text-sm text-[#F7F4EC]/75 max-w-xl leading-relaxed">
              {t.trade.kitsSubtext}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PROJECT_BUNDLES.map((bundle) => {
              const items = bundle.itemCodes
                .map((code) => catalogByCode.get(code.toUpperCase()))
                .filter((item): item is CatalogItem => Boolean(item));
              const checkedCount = items.filter(
                (item) => bundleSelections[bundle.id]?.[item.itemCode],
              ).length;

              return (
                <article
                  key={bundle.id}
                  className="cursor-hammer bg-[#1F2421] border border-white/12 hover:border-white/25 rounded-xl p-6 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                      <span className="text-[#E35D61]">{bundle.code}</span>
                      <span className="text-[#F7F4EC]/55 tabular-nums">
                        {checkedCount} / {items.length} {t.trade.selectedSuffix}
                      </span>
                    </div>

                    <h3 className="font-slab font-bold text-xl text-white mt-2">
                      {bundle.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#F7F4EC]/70 mt-2 leading-relaxed">
                      {bundle.summary}
                    </p>

                    <div className="mt-5 pt-4 border-t border-white/10 space-y-2.5">
                      {items.map((item) => {
                        const checked = Boolean(bundleSelections[bundle.id]?.[item.itemCode]);
                        return (
                          <label
                            key={item.itemCode}
                            className="flex items-start gap-2.5 cursor-pointer text-xs sm:text-[13px] text-[#F7F4EC]/90 hover:text-white"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleBundleItem(bundle.id, item.itemCode)}
                              className="mt-0.5 w-4 h-4 rounded border-white/30 accent-[#C1292E] shrink-0"
                            />
                            <span className="flex-1 leading-snug">
                              <span className="font-medium block">{item.name}</span>
                              <span className="text-[11px] text-[#F7F4EC]/55">
                                #{item.itemCode} · {item.defaultUnit}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddBundle(bundle.id, bundle.title, bundle.itemCodes)}
                    className="cursor-hammer mt-6 w-full h-11 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-xs sm:text-sm px-4 rounded-md transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <PackagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.trade.addBundleCta}</span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        {/* Part 2: Bulk Material List Parser */}
        <div className="border-t border-white/12 pt-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Explainer */}
            <div className="lg:col-span-5 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E35D61]">
                {t.trade.parserEyebrow}
              </p>
              <h2 className="font-slab font-bold text-2xl sm:text-3xl text-white tracking-tight">
                {t.trade.parserHeading}
              </h2>
              <p className="text-sm text-[#F7F4EC]/75 leading-relaxed">
                {t.trade.parserSubtext}
              </p>

              <div className="bg-[#1F2421] border border-white/12 rounded-lg p-4 space-y-1.5 text-xs">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7F4EC]/60 mb-2">
                  {t.trade.examplesHeading}
                </div>
                <p className="font-mono text-[#F7F4EC]/90">Albion Door Cylinder Lock x10</p>
                <p className="font-mono text-[#F7F4EC]/90">Hinges 4&quot; Stainless Steel (3mm) x20</p>
                <p className="font-mono text-[#F7F4EC]/90">Tata cutting disc x50</p>
              </div>
            </div>

            {/* Right Interactive Parser Card */}
            <div className="lg:col-span-7 bg-[#1F2421] border border-white/12 rounded-xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="bulk-material-textarea"
                  className="text-xs font-semibold uppercase tracking-[0.1em] text-[#F7F4EC]/80"
                >
                  {t.trade.pasteLabel}
                </label>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F7F4EC] hover:text-[#E35D61] underline transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.trade.loadSample}</span>
                </button>
              </div>

              <textarea
                id="bulk-material-textarea"
                rows={5}
                value={rawBulkText}
                onChange={(e) => setRawBulkText(e.target.value)}
                placeholder={'Albion Door Cylinder Lock x10\nFevicol-SH Glue x5\nTata cutting disc x50'}
                className="w-full bg-[#161917] border border-white/18 rounded-lg p-3.5 font-mono text-xs sm:text-sm text-[#F7F4EC] placeholder:text-[#F7F4EC]/35 focus:outline-none focus:border-[#F7F4EC]/70"
              />

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleMatchBulkList()}
                  className="h-10 bg-[#1B4332] hover:bg-[#265843] text-[#F7F4EC] font-semibold text-xs sm:text-sm px-5 rounded-md border border-white/15 transition-colors inline-flex items-center gap-2"
                >
                  <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.trade.matchButton}</span>
                </button>

                {(rawBulkText || parsedRows) && (
                  <button
                    type="button"
                    onClick={handleClearBulk}
                    className="h-10 px-3 text-xs font-medium text-[#F7F4EC]/65 hover:text-white transition-colors"
                  >
                    {t.trade.clearButton}
                  </button>
                )}
              </div>

              {/* Match Results */}
              {parsedRows && (
                <div className="mt-6 pt-5 border-t border-white/12 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      data-testid="bulk-match-summary"
                      className="text-xs font-semibold text-[#F7F4EC] tabular-nums"
                    >
                      {totalMatchedCount} / {parsedRows.length} {t.trade.matchedSummarySuffix}
                    </div>
                    <button
                      type="button"
                      onClick={handleAddSelectedMatches}
                      disabled={selectedMatchedRows.length === 0}
                      className="cursor-hammer h-9 bg-[#C1292E] hover:bg-[#9E1E22] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-xs px-4 rounded-md transition-colors whitespace-nowrap"
                    >
                      {t.trade.addSelectedPrefix} ({selectedMatchedRows.length}){' '}
                      {t.trade.addSelectedSuffix}
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-white/12 rounded-lg">
                    <table className="w-full min-w-[540px] text-left text-xs">
                      <thead className="bg-[#161917] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F7F4EC]/65 border-b border-white/12">
                        <tr>
                          <th className="px-3 py-2.5 w-10">{t.trade.colPick}</th>
                          <th className="px-3 py-2.5">{t.trade.colInput}</th>
                          <th className="px-3 py-2.5">{t.trade.colMatched}</th>
                          <th className="px-3 py-2.5">{t.trade.colQty}</th>
                          <th className="px-3 py-2.5">{t.trade.colStatus}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {parsedRows.map((row) => (
                          <tr
                            key={row.lineId}
                            className={row.matchedItem ? 'bg-transparent' : 'bg-[#C1292E]/10'}
                          >
                            <td className="px-3 py-2.5">
                              {row.matchedItem ? (
                                <input
                                  type="checkbox"
                                  checked={row.selected}
                                  onChange={() => toggleParsedRow(row.lineId)}
                                  aria-label={`Select matched item ${row.matchedItem.name}`}
                                  className="w-4 h-4 rounded accent-[#C1292E]"
                                />
                              ) : (
                                <span className="text-[#F7F4EC]/35">—</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-[#F7F4EC]/80">
                              {row.rawLine}
                            </td>
                            <td className="px-3 py-2.5">
                              {row.matchedItem ? (
                                <div>
                                  <span className="font-medium text-white">
                                    {row.matchedItem.name}
                                  </span>
                                  <span className="text-[11px] text-[#F7F4EC]/55 ml-1.5 tabular-nums">
                                    (#{row.matchedItem.itemCode})
                                  </span>
                                </div>
                              ) : (
                                <span className="text-[#F7F4EC]/55 italic">
                                  {t.trade.noDirectMatch}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums font-medium whitespace-nowrap">
                              {row.qty} {row.matchedItem ? row.matchedItem.defaultUnit : ''}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              {row.matchedItem ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7AD0A6]">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.trade.statusMatched}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F28B8E]">
                                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{t.trade.statusAskShop}</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

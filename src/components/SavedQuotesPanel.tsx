import { useEffect, useRef, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import type { Language, Translations } from '../data/translations';
import { toBengaliDigits } from '../utils/catalogLogic';
import { formatDhakaDate } from '../utils/dhakaHours';
import type { SavedQuote } from '../utils/savedQuotes';

interface SavedQuotesPanelProps {
  t: Translations;
  language: Language;
  savedQuotes: SavedQuote[];
  currentEntryCount: number;
  onReorderQuote: (quote: SavedQuote, mode: 'replace' | 'merge') => void;
  onRenameQuote: (id: string, nextLabel: string) => void;
  onDeleteQuote: (id: string) => void;
  onClearAllSaved: () => void;
}

export function SavedQuotesPanel({
  t,
  language,
  savedQuotes,
  currentEntryCount,
  onReorderQuote,
  onRenameQuote,
  onDeleteQuote,
  onClearAllSaved,
}: SavedQuotesPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [pendingReorderId, setPendingReorderId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const deleteTimerRef = useRef<number | null>(null);
  const clearAllTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current !== null) window.clearTimeout(deleteTimerRef.current);
      if (clearAllTimerRef.current !== null) window.clearTimeout(clearAllTimerRef.current);
    };
  }, []);

  const formattedCount =
    language === 'bn' ? toBengaliDigits(savedQuotes.length) : String(savedQuotes.length);

  const handleStartRename = (quote: SavedQuote) => {
    setPendingReorderId(null);
    setPendingDeleteId(null);
    setRenamingId(quote.id);
    setRenameDraft(quote.label);
  };

  const handleConfirmRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      onRenameQuote(id, trimmed);
    }
    setRenamingId(null);
    setRenameDraft('');
  };

  const handleDeleteClick = (id: string) => {
    setPendingReorderId(null);
    if (pendingDeleteId === id) {
      if (deleteTimerRef.current !== null) {
        window.clearTimeout(deleteTimerRef.current);
        deleteTimerRef.current = null;
      }
      setPendingDeleteId(null);
      onDeleteQuote(id);
      return;
    }
    if (deleteTimerRef.current !== null) {
      window.clearTimeout(deleteTimerRef.current);
    }
    setPendingDeleteId(id);
    deleteTimerRef.current = window.setTimeout(() => {
      setPendingDeleteId(null);
      deleteTimerRef.current = null;
    }, 3000);
  };

  const handleReorderClick = (quote: SavedQuote) => {
    setRenamingId(null);
    setPendingDeleteId(null);
    if (currentEntryCount === 0) {
      setPendingReorderId(null);
      onReorderQuote(quote, 'replace');
      setIsOpen(false);
      return;
    }
    setPendingReorderId((prev) => (prev === quote.id ? null : quote.id));
  };

  const handleClearAllSavedClick = () => {
    if (confirmClearAll) {
      if (clearAllTimerRef.current !== null) {
        window.clearTimeout(clearAllTimerRef.current);
        clearAllTimerRef.current = null;
      }
      setConfirmClearAll(false);
      onClearAllSaved();
      return;
    }
    setConfirmClearAll(true);
    clearAllTimerRef.current = window.setTimeout(() => {
      setConfirmClearAll(false);
      clearAllTimerRef.current = null;
    }, 3000);
  };

  return (
    <section
      data-testid="saved-quotes-section"
      className="bg-white border border-[#DDD7C8] rounded-lg overflow-hidden"
    >
      <button
        type="button"
        data-testid="saved-quotes-toggle"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#161917] hover:text-[#1B4332] hover:bg-[#F7F4EC]/70 transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <Bookmark className="w-3.5 h-3.5 text-[#1B4332] shrink-0" aria-hidden="true" />
          <span className="truncate">
            {t.drawer.savedQuotesToggle} ({formattedCount})
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 shrink-0 text-[#161917]/65" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4 shrink-0 text-[#161917]/65" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          data-testid="saved-quotes-list"
          className="border-t border-[#DDD7C8] p-3 space-y-2.5 bg-[#F7F4EC]/50"
        >
          <p className="text-[11px] text-[#161917]/60">{t.drawer.savedOnDeviceNote}</p>

          {savedQuotes.length === 0 ? (
            <p className="text-xs text-[#161917]/65 py-2">{t.drawer.noSavedQuotes}</p>
          ) : (
            <>
              <div className="space-y-2">
                {savedQuotes.map((quote) => {
                  const isRenaming = renamingId === quote.id;
                  const isConfirmingDelete = pendingDeleteId === quote.id;
                  const isConfirmingReorder = pendingReorderId === quote.id;
                  const dateText = formatDhakaDate(new Date(quote.savedAt), language);
                  const itemCountText =
                    language === 'bn'
                      ? toBengaliDigits(quote.items.length)
                      : String(quote.items.length);

                  return (
                    <div
                      key={quote.id}
                      data-testid="saved-quote-card"
                      className="bg-white border border-[#DDD7C8] rounded-md p-3 space-y-2"
                    >
                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleConfirmRename(quote.id);
                          }}
                          className="space-y-2"
                        >
                          <input
                            type="text"
                            value={renameDraft}
                            maxLength={120}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            aria-label={t.drawer.saveLabelPlaceholder}
                            placeholder={t.drawer.saveLabelPlaceholder}
                            className="w-full min-h-[44px] bg-[#F7F4EC]/70 border border-[#1B4332] rounded-md px-2.5 text-xs text-[#161917] focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="submit"
                              className="min-h-[44px] px-3 rounded-md bg-[#1B4332] hover:bg-[#122D21] text-white text-xs font-semibold cursor-pointer"
                            >
                              {t.drawer.saveBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(null);
                                setRenameDraft('');
                              }}
                              className="min-h-[44px] px-3 rounded-md bg-[#EFECE2] hover:bg-[#DDD7C8] text-[#161917] text-xs font-medium cursor-pointer"
                            >
                              {t.drawer.cancelBtn}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-xs text-[#161917] break-words">
                                {quote.label}
                              </span>
                              {quote.sent && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#1B4332]/12 text-[#1B4332]">
                                  {t.drawer.sentTag}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#161917]/65 tabular-nums">
                              {dateText} · {itemCountText}{' '}
                              {quote.items.length === 1
                                ? t.drawer.lineItemSingular
                                : t.drawer.lineItemPlural}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <button
                              type="button"
                              data-testid="saved-quote-reorder-btn"
                              onClick={() => handleReorderClick(quote)}
                              className="min-h-[44px] px-2.5 rounded-md bg-[#1B4332] hover:bg-[#122D21] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{t.drawer.reorderBtn}</span>
                            </button>

                            <button
                              type="button"
                              data-testid="saved-quote-rename-btn"
                              onClick={() => handleStartRename(quote)}
                              className="min-h-[44px] px-2.5 rounded-md bg-[#F7F4EC] hover:bg-[#EFECE2] text-[#161917] border border-[#DDD7C8] text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{t.drawer.renameBtn}</span>
                            </button>

                            <button
                              type="button"
                              data-testid="saved-quote-delete-btn"
                              data-confirming={isConfirmingDelete ? 'true' : 'false'}
                              onClick={() => handleDeleteClick(quote.id)}
                              className={`min-h-[44px] px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                isConfirmingDelete
                                  ? 'bg-[#C1292E] text-white'
                                  : 'bg-white hover:bg-[#C1292E]/8 text-[#C1292E] border border-[#DDD7C8]'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {isConfirmingDelete
                                  ? t.drawer.tapAgainConfirm
                                  : t.drawer.deleteBtn}
                              </span>
                            </button>
                          </div>

                          {isConfirmingReorder && (
                            <div
                              data-testid="saved-quote-reorder-prompt"
                              className="mt-2 pt-2 border-t border-[#DDD7C8] space-y-2"
                            >
                              <p className="text-xs font-medium text-[#161917]">
                                {t.drawer.replaceOrAddPrompt}
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  data-testid="saved-quote-replace-btn"
                                  onClick={() => {
                                    setPendingReorderId(null);
                                    onReorderQuote(quote, 'replace');
                                    setIsOpen(false);
                                  }}
                                  className="min-h-[44px] px-3 rounded-md bg-[#1B4332] hover:bg-[#122D21] text-white text-xs font-semibold cursor-pointer"
                                >
                                  {t.drawer.replaceListBtn}
                                </button>
                                <button
                                  type="button"
                                  data-testid="saved-quote-merge-btn"
                                  onClick={() => {
                                    setPendingReorderId(null);
                                    onReorderQuote(quote, 'merge');
                                    setIsOpen(false);
                                  }}
                                  className="min-h-[44px] px-3 rounded-md bg-white hover:bg-[#EFECE2] text-[#161917] border border-[#1B4332]/40 text-xs font-semibold cursor-pointer"
                                >
                                  {t.drawer.addToListBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingReorderId(null)}
                                  className="min-h-[44px] px-2.5 rounded-md text-xs font-medium text-[#161917]/70 hover:text-[#161917] cursor-pointer"
                                >
                                  {t.drawer.cancelBtn}
                                </button>
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  data-testid="saved-quotes-clear-all-btn"
                  data-confirming={confirmClearAll ? 'true' : 'false'}
                  onClick={handleClearAllSavedClick}
                  className={`min-h-[44px] px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    confirmClearAll
                      ? 'bg-[#C1292E] text-white'
                      : 'text-[#C1292E] hover:underline'
                  }`}
                >
                  {confirmClearAll ? t.drawer.tapAgainConfirm : t.drawer.clearAllSavedBtn}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

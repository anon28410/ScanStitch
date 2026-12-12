import { useEffect, useId, useRef, useState } from 'react';
import { ScanMode, ScannedPage } from '../types';

interface ReviewViewProps {
  mode: ScanMode;
  oddCount: number;
  evenCount: number;
  reverseEven: boolean;
  hasManualOrder: boolean;
  stitchedPages: ScannedPage[];
  filename: string;
  lossless: boolean;
  isExporting: boolean;
  onBackToCamera: () => void;
  onRequestClearAll: () => void;
  onResetAutoStitch: () => void;
  onToggleReverseEven: () => void;
  onScanEvenPass: () => void;
  onMovePage: (index: number, direction: -1 | 1) => void;
  onRetakePage: (id: string) => void;
  onDeletePage: (id: string) => void;
  onFilenameChange: (value: string) => void;
  onToggleLossless: () => void;
  onExportPdf: () => void;
}

export function ReviewView({
  mode,
  oddCount,
  evenCount,
  reverseEven,
  hasManualOrder,
  stitchedPages,
  filename,
  lossless,
  isExporting,
  onBackToCamera,
  onRequestClearAll,
  onResetAutoStitch,
  onToggleReverseEven,
  onScanEvenPass,
  onMovePage,
  onRetakePage,
  onDeletePage,
  onFilenameChange,
  onToggleLossless,
  onExportPdf,
}: ReviewViewProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const lightboxRef = useRef<HTMLDialogElement | null>(null);
  const lightboxTitleId = useId();

  const resolvedPreviewIndex =
    previewIndex !== null && previewIndex < stitchedPages.length
      ? previewIndex
      : null;
  const previewPage =
    resolvedPreviewIndex !== null ? stitchedPages[resolvedPreviewIndex] : null;

  const hasCompressedPages =
    lossless &&
    stitchedPages.some((p) => p.dataUrl.startsWith('data:image/jpeg'));

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;

    if (previewPage && !dialog.open) {
      dialog.showModal();
    } else if (!previewPage && dialog.open) {
      dialog.close();
    }
  }, [previewPage]);

  function handleLightboxClose() {
    setPreviewIndex(null);
  }

  function handleLightboxBackdropClick(e: React.MouseEvent<HTMLDialogElement>) {
    if (e.target === lightboxRef.current) {
      lightboxRef.current.close();
    }
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#06060a] text-zinc-100">
      {/* Top Structural Bar */}
      <header className="grid h-12 shrink-0 grid-cols-[6.5rem_1fr_6.5rem] items-stretch divide-x divide-white/12 border-b border-white/12 bg-[#06060a] font-mono text-[11px] tracking-[0.14em] uppercase">
        <button
          type="button"
          onClick={onBackToCamera}
          className="flex items-center justify-center text-zinc-300 transition hover:bg-white/[0.04] hover:text-white"
        >
          ← CAMERA
        </button>

        <h1 className="flex items-center justify-center font-medium text-white tabular-nums">
          PAGES [{String(stitchedPages.length).padStart(2, '0')}]
        </h1>

        <button
          type="button"
          onClick={onRequestClearAll}
          disabled={stitchedPages.length === 0}
          className="flex items-center justify-center text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-30"
        >
          CLEAR
        </button>
      </header>

      {/* Duplex Control Rule */}
      {mode === 'alternate' && (
        <div className="flex shrink-0 flex-wrap items-stretch justify-between border-b border-white/12 bg-[#06060a] font-mono text-[10px] tracking-[0.12em] uppercase tabular-nums">
          <div className="flex items-center gap-2 px-3 py-2.5 text-zinc-400 sm:px-4">
            <span>
              ODD {String(oddCount).padStart(2, '0')} / EVEN{' '}
              {String(evenCount).padStart(2, '0')}
            </span>
            {oddCount !== evenCount && (
              <span className="text-zinc-500">· UNMATCHED</span>
            )}
          </div>

          <div className="ml-auto flex items-stretch divide-x divide-white/12 border-l border-white/12">
            {hasManualOrder && (
              <button
                type="button"
                onClick={onResetAutoStitch}
                className="px-2.5 py-2.5 text-zinc-400 transition hover:bg-white/[0.04] hover:text-white sm:px-3"
              >
                RESET
              </button>
            )}
            <button
              type="button"
              onClick={onToggleReverseEven}
              aria-pressed={reverseEven}
              className={`px-2.5 py-2.5 transition hover:bg-white/[0.04] sm:px-3 ${
                reverseEven ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              REV: {reverseEven ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onScanEvenPass}
              className="px-3 py-2.5 text-white transition hover:bg-white/[0.04] sm:px-3.5"
            >
              SCAN EVEN →
            </button>
          </div>
        </div>
      )}

      {/* Light-Table Grid */}
      <main className="min-h-0 flex-1 overflow-y-auto">
        {stitchedPages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
            <p className="font-mono text-xs tracking-[0.14em] text-zinc-500 uppercase">
              NO PAGES SCANNED
            </p>
            <button
              type="button"
              onClick={onBackToCamera}
              className="border border-white/20 px-5 py-2.5 font-mono text-[11px] tracking-[0.14em] text-zinc-200 uppercase transition hover:border-white/50 hover:text-white"
            >
              OPEN CAMERA
            </button>
          </div>
        ) : (
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 p-4 sm:grid-cols-3 sm:p-6 lg:grid-cols-4">
            {stitchedPages.map((page, index) => {
              const isPng = page.dataUrl.startsWith('data:image/png');
              const metaTags = [
                page.source !== 'standard' ? page.source : null,
                isPng ? 'PNG' : 'JPG',
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <article
                  key={page.id}
                  className="flex flex-col border border-white/12 bg-[#06060a]"
                >
                  {/* Top Metadata & Reorder Bar */}
                  <div className="flex items-stretch border-b border-white/10 font-mono text-[10px] tracking-[0.06em] uppercase tabular-nums">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1.5">
                      <span className="text-white">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate text-zinc-500">{metaTags}</span>
                    </div>
                    <div className="flex items-stretch divide-x divide-white/10 border-l border-white/10">
                      <button
                        type="button"
                        onClick={() => onMovePage(index, -1)}
                        disabled={index === 0}
                        title="Move earlier"
                        aria-label={`Move page ${index + 1} earlier`}
                        className="w-6 text-zinc-400 transition hover:bg-white/[0.04] hover:text-white disabled:opacity-20"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => onMovePage(index, 1)}
                        disabled={index === stitchedPages.length - 1}
                        title="Move later"
                        aria-label={`Move page ${index + 1} later`}
                        className="w-6 text-zinc-400 transition hover:bg-white/[0.04] hover:text-white disabled:opacity-20"
                      >
                        ↓
                      </button>
                    </div>
                  </div>

                  {/* Thumbnail Preview Trigger */}
                  <button
                    type="button"
                    onClick={() => setPreviewIndex(index)}
                    aria-label={`Inspect page ${index + 1}`}
                    className="aspect-[3/4] w-full bg-black/50 p-2 transition hover:bg-black/30 focus-visible:outline-1 focus-visible:outline-white"
                  >
                    <img
                      src={page.dataUrl}
                      alt={`Page ${index + 1}`}
                      className="h-full w-full object-contain"
                    />
                  </button>

                  {/* Bottom Action Bar */}
                  <div className="grid grid-cols-2 divide-x divide-white/10 border-t border-white/10 font-mono text-[10px] tracking-[0.12em] uppercase">
                    <button
                      type="button"
                      onClick={() => onRetakePage(page.id)}
                      aria-label={`Retake page ${index + 1}`}
                      className="py-2 text-zinc-300 transition hover:bg-white/[0.04] hover:text-white"
                    >
                      RETAKE
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePage(page.id)}
                      aria-label={`Delete page ${index + 1}`}
                      className="py-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400"
                    >
                      DELETE
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Bottom Export Dock */}
      <footer className="shrink-0 divide-y divide-white/10 border-t border-white/12 bg-[#06060a] pb-[env(safe-area-inset-bottom)]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] uppercase">
          <button
            type="button"
            role="switch"
            aria-checked={lossless}
            onClick={onToggleLossless}
            className="flex items-center gap-2 text-zinc-400 transition hover:text-white"
          >
            <span>LOSSLESS PNG</span>
            <span className={lossless ? 'text-white' : 'text-zinc-500'}>
              [{lossless ? 'ON' : 'OFF'}]
            </span>
          </button>

          {hasCompressedPages && (
            <span className="text-zinc-500">EXISTING PAGES STAY JPG</span>
          )}
        </div>

        <div className="flex flex-col divide-y divide-white/12 sm:flex-row sm:divide-x sm:divide-y-0">
          <input
            type="text"
            value={filename}
            onChange={(e) => onFilenameChange(e.target.value)}
            placeholder="scan.pdf"
            aria-label="PDF filename"
            className="flex-1 bg-transparent px-4 py-3.5 font-mono text-xs text-white placeholder:text-zinc-600 focus:bg-white/[0.03] focus:outline-none"
          />
          <button
            type="button"
            onClick={onExportPdf}
            disabled={stitchedPages.length === 0 || isExporting}
            className="bg-white px-7 py-3.5 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#06060a] uppercase tabular-nums transition hover:bg-zinc-200 disabled:bg-zinc-900 disabled:text-zinc-600"
          >
            {isExporting
              ? 'BUILDING PDF...'
              : `EXPORT PDF [${String(stitchedPages.length).padStart(2, '0')}]`}
          </button>
        </div>
      </footer>

      {/* Native <dialog> Page Lightbox */}
      <dialog
        ref={lightboxRef}
        aria-labelledby={lightboxTitleId}
        onClose={handleLightboxClose}
        onClick={handleLightboxBackdropClick}
        {...({ closedby: 'any' } as Record<string, string>)}
        className="m-auto max-h-[90dvh] w-[min(48rem,calc(100vw-2rem))] max-w-none overflow-hidden border border-white/15 bg-[#06060a] p-0 text-zinc-100"
      >
        {previewPage && resolvedPreviewIndex !== null && (
          <div className="flex max-h-[90dvh] flex-col">
            <div className="flex items-center justify-between border-b border-white/12 px-4 py-2 font-mono text-[11px] tracking-[0.14em] uppercase tabular-nums">
              <h2 id={lightboxTitleId} className="text-white">
                PAGE {String(resolvedPreviewIndex + 1).padStart(2, '0')} ·{' '}
                {previewPage.width}×{previewPage.height} ·{' '}
                {previewPage.dataUrl.startsWith('data:image/png')
                  ? 'PNG'
                  : 'JPG'}
              </h2>
              <form method="dialog">
                <button
                  type="submit"
                  autoFocus
                  aria-label="Close preview"
                  className="-mr-2 px-3 py-1.5 text-zinc-400 transition hover:text-white"
                >
                  CLOSE ×
                </button>
              </form>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-black p-4">
              <img
                src={previewPage.dataUrl}
                alt={`Full preview of page ${resolvedPreviewIndex + 1}`}
                className="max-h-[75dvh] w-auto object-contain"
              />
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

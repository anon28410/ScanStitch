import React, { useEffect, useRef, useState } from 'react';
import { ScanMode, ScanPass, ScannedPage } from '../types';

interface CameraOption {
  deviceId: string;
  label: string;
}

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  mode: ScanMode;
  pass: ScanPass;
  reverseEven: boolean;
  docFilter: boolean;
  lossless: boolean;
  retakeId: string | null;
  flash: boolean;
  flashKey: number;
  cameraReady: boolean;
  cameraError: string | null;
  cameras: CameraOption[];
  currentCameraId: string | null;
  currentCameraLabel: string;
  cameraMenuOpen: boolean;
  oddCount: number;
  evenCount: number;
  stitchedPages: ScannedPage[];
  nextPageLabel: string;
  onModeChange: (mode: ScanMode) => void;
  onPassChange: (pass: ScanPass) => void;
  onToggleReverseEven: () => void;
  onToggleDocFilter: () => void;
  onToggleLossless: () => void;
  onCancelRetake: () => void;
  onToggleCameraMenu: () => void;
  onCloseCameraMenu: () => void;
  onSelectCamera: (deviceId: string) => void;
  onCapture: () => void;
  onTriggerUpload: () => void;
  onSimulate: () => void;
  onOpenReview: () => void;
}

export function CameraView({
  videoRef,
  mode,
  pass,
  reverseEven,
  docFilter,
  lossless,
  retakeId,
  flash,
  flashKey,
  cameraReady,
  cameraError,
  cameras,
  currentCameraId,
  currentCameraLabel,
  cameraMenuOpen,
  oddCount,
  evenCount,
  stitchedPages,
  nextPageLabel,
  onModeChange,
  onPassChange,
  onToggleReverseEven,
  onToggleDocFilter,
  onToggleLossless,
  onCancelRetake,
  onToggleCameraMenu,
  onCloseCameraMenu,
  onSelectCamera,
  onCapture,
  onTriggerUpload,
  onSimulate,
  onOpenReview,
}: CameraViewProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);
  const cameraMenuRef = useRef<HTMLDivElement | null>(null);
  const optionsMenuRef = useRef<HTMLDivElement | null>(null);
  const latestPage = stitchedPages[stitchedPages.length - 1] ?? null;

  useEffect(() => {
    if (!cameraMenuOpen) return;

    function handlePointerDown(e: PointerEvent) {
      if (
        cameraMenuRef.current &&
        !cameraMenuRef.current.contains(e.target as Node)
      ) {
        onCloseCameraMenu();
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCloseCameraMenu();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [cameraMenuOpen, onCloseCameraMenu]);

  useEffect(() => {
    if (!optionsOpen) return;

    function handlePointerDown(e: PointerEvent) {
      if (
        optionsMenuRef.current &&
        !optionsMenuRef.current.contains(e.target as Node)
      ) {
        setOptionsOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOptionsOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [optionsOpen]);

  const activeFlags = [
    docFilter ? 'B&W' : null,
    lossless ? 'PNG' : null,
    mode === 'alternate' && reverseEven ? 'REV' : null,
  ].filter(Boolean);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#06060a] text-zinc-100">
      {/* Top Structural Bar */}
      <header className="relative z-30 grid h-12 shrink-0 grid-cols-[5.5rem_1fr_5.5rem] items-stretch border-b border-white/12 bg-[#06060a] font-mono text-[11px] tracking-[0.12em] uppercase sm:grid-cols-[7rem_1fr_7rem]">
        <div aria-hidden="true" />

        {retakeId ? (
          <div className="flex items-center justify-center border-x border-white/12 px-2 text-white tabular-nums">
            {nextPageLabel}
          </div>
        ) : (
          <div
            role="group"
            aria-label="Scan mode"
            className="grid grid-cols-2 divide-x divide-white/12 border-x border-white/12"
          >
            <button
              type="button"
              onClick={() => onModeChange('standard')}
              className={`relative flex items-center justify-center transition ${
                mode === 'standard'
                  ? 'text-white after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-white'
                  : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              STANDARD
            </button>
            <button
              type="button"
              onClick={() => onModeChange('alternate')}
              className={`relative flex items-center justify-center transition ${
                mode === 'alternate'
                  ? 'text-white after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-white'
                  : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              DUPLEX
            </button>
          </div>
        )}

        {retakeId ? (
          <button
            type="button"
            onClick={onCancelRetake}
            className="flex w-full items-center justify-center text-zinc-400 transition hover:bg-white/[0.04] hover:text-white"
          >
            CANCEL
          </button>
        ) : (
          <div ref={optionsMenuRef} className="relative flex items-stretch">
            <button
              type="button"
              onClick={() => setOptionsOpen((open) => !open)}
              aria-expanded={optionsOpen}
              aria-haspopup="menu"
              aria-label="Scanner options"
              className={`relative flex h-full w-full items-center justify-center transition hover:bg-white/[0.04] ${
                optionsOpen
                  ? 'text-white after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-white'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              OPTIONS
            </button>

            {optionsOpen && (
              <div
                role="menu"
                aria-label="Scanner options"
                className="absolute top-full right-0 z-40 w-60 divide-y divide-white/10 border-b border-l border-white/15 bg-[#06060a]"
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={docFilter}
                  onClick={onToggleDocFilter}
                  className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-white/[0.04]"
                >
                  <span className="text-zinc-300">B&amp;W FILTER</span>
                  <span className={docFilter ? 'text-white' : 'text-zinc-600'}>
                    {docFilter ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={lossless}
                  onClick={onToggleLossless}
                  className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-white/[0.04]"
                >
                  <span className="text-zinc-300">LOSSLESS PNG</span>
                  <span className={lossless ? 'text-white' : 'text-zinc-600'}>
                    {lossless ? 'ON' : 'OFF'}
                  </span>
                </button>

                {mode === 'alternate' && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={reverseEven}
                    onClick={onToggleReverseEven}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-white/[0.04]"
                  >
                    <span className="text-zinc-300">REVERSE EVEN</span>
                    <span
                      className={reverseEven ? 'text-white' : 'text-zinc-600'}
                    >
                      {reverseEven ? 'ON' : 'OFF'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setOptionsOpen(false);
                    onSimulate();
                  }}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-zinc-400 transition hover:bg-white/[0.04] hover:text-white"
                >
                  <span>SIMULATE PAGE</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Duplex Sub-Rule */}
      {mode === 'alternate' && !retakeId && (
        <div className="relative z-20 grid h-10 shrink-0 grid-cols-2 divide-x divide-white/12 border-b border-white/12 bg-[#06060a] font-mono text-[11px] tracking-[0.14em] uppercase tabular-nums">
          <button
            type="button"
            onClick={() => onPassChange('odd')}
            className={`relative transition hover:bg-white/[0.03] ${
              pass === 'odd'
                ? 'text-white after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-white'
                : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            ODD · {String(oddCount).padStart(2, '0')}
          </button>
          <button
            type="button"
            onClick={() => onPassChange('even')}
            className={`relative transition hover:bg-white/[0.03] ${
              pass === 'even'
                ? 'text-white after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-white'
                : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            EVEN · {String(evenCount).padStart(2, '0')}
          </button>
        </div>
      )}

      {/* Live Viewfinder */}
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover transition-[filter] duration-200 ${
            docFilter ? 'grayscale contrast-125' : ''
          }`}
        />

        {/* Camera Initializing State */}
        {!cameraReady && !cameraError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="font-mono text-[10px] tracking-[0.18em] text-zinc-500 uppercase">
              INITIALIZING CAMERA...
            </span>
          </div>
        )}

        {/* Precision 1px Optical Reticle */}
        {!cameraError && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-10 bottom-14 sm:inset-x-10 sm:top-12 sm:bottom-14"
          >
            <span className="absolute top-0 left-0 h-5 w-5 border-t border-l border-white/75" />
            <span className="absolute top-0 right-0 h-5 w-5 border-t border-r border-white/75" />
            <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/75" />
            <span className="absolute right-0 bottom-0 h-5 w-5 border-r border-b border-white/75" />
            <span className="absolute top-1/2 left-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-white/25" />
            <span className="absolute top-1/2 left-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-white/25" />
          </div>
        )}

        {/* Pure Text Live Telemetry */}
        <div className="pointer-events-none absolute top-3 left-3.5 font-mono text-[10px] tracking-[0.16em] text-white/85 uppercase tabular-nums drop-shadow">
          {nextPageLabel}
          {activeFlags.length > 0 && ` · ${activeFlags.join(' · ')}`}
        </div>

        {/* Lens Line Selector */}
        {cameras.length > 1 && !cameraError && (
          <div
            ref={cameraMenuRef}
            className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2"
          >
            {cameraMenuOpen && (
              <div
                role="listbox"
                aria-label="Select camera lens"
                className="absolute bottom-full left-1/2 mb-1.5 w-60 max-w-[calc(100vw-2rem)] -translate-x-1/2 border border-white/20 bg-[#06060a]"
              >
                <div className="max-h-52 divide-y divide-white/10 overflow-y-auto">
                  {cameras.map((cam) => {
                    const isSelected = cam.deviceId === currentCameraId;
                    return (
                      <button
                        key={cam.deviceId}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => onSelectCamera(cam.deviceId)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-mono text-[10px] tracking-[0.12em] uppercase transition ${
                          isSelected
                            ? 'bg-white text-[#06060a]'
                            : 'text-zinc-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <span className="truncate">{cam.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleCameraMenu}
              aria-expanded={cameraMenuOpen}
              aria-haspopup="listbox"
              title="Switch camera lens"
              className="flex items-center gap-1.5 border border-white/20 bg-[#06060a]/85 px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] text-zinc-200 uppercase transition hover:border-white/40 hover:text-white"
            >
              <span className="max-w-44 truncate">{currentCameraLabel}</span>
              <span>▾</span>
            </button>
          </div>
        )}

        {/* Shutter Flash */}
        {flash && flashKey > 0 && (
          <div
            key={flashKey}
            className="animate-shutter-flash pointer-events-none absolute inset-0 z-30 bg-white"
          />
        )}

        {/* Camera Unavailable Overlay */}
        {cameraError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#06060a]/90 p-4">
            <div className="w-[min(22rem,calc(100vw-2rem))] border border-white/15 bg-[#06060a]">
              <div className="border-b border-white/10 px-4 py-2.5 font-mono text-[10px] tracking-[0.16em] text-zinc-400 uppercase">
                CAMERA UNAVAILABLE
              </div>
              <p className="px-4 py-4 text-xs leading-relaxed text-zinc-400">
                {cameraError}
              </p>
              <div className="grid grid-cols-2 divide-x divide-white/12 border-t border-white/12 font-mono text-[11px] tracking-[0.12em] uppercase">
                <button
                  type="button"
                  onClick={onTriggerUpload}
                  className="bg-white py-3 font-semibold text-[#06060a] transition hover:bg-zinc-200"
                >
                  UPLOAD
                </button>
                <button
                  type="button"
                  onClick={onSimulate}
                  className="py-3 text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
                >
                  SIMULATE
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Structural Dock */}
      <footer className="shrink-0 border-t border-white/12 bg-[#06060a] pb-[env(safe-area-inset-bottom)]">
        <div className="grid h-20 grid-cols-3 items-stretch divide-x divide-white/12">
          <button
            type="button"
            onClick={onTriggerUpload}
            className="flex items-center justify-center px-2 font-mono text-[11px] tracking-[0.11em] whitespace-nowrap text-zinc-300 uppercase transition hover:bg-white/[0.04] hover:text-white"
          >
            UPLOAD
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onCapture}
              disabled={!cameraReady}
              aria-label="Capture page"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-white/85 p-1.5 transition disabled:opacity-25"
            >
              <span className="h-full w-full rounded-full bg-white transition-transform active:scale-90" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenReview}
            disabled={stitchedPages.length === 0}
            className="flex items-center justify-center gap-2 px-2 font-mono text-[11px] tracking-[0.11em] whitespace-nowrap text-white uppercase transition hover:bg-white/[0.04] disabled:text-zinc-600"
          >
            {latestPage && (
              <img
                src={latestPage.dataUrl}
                alt="Latest scanned page"
                className="hidden h-8 w-6 border border-white/25 object-cover sm:block"
              />
            )}
            <span className="tabular-nums">
              REVIEW · {String(stitchedPages.length).padStart(2, '0')}
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
}

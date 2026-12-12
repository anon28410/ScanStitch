import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppView, ScanMode, ScanPass, ScannedPage } from './types';
import {
  captureFromFile,
  captureFromVideo,
  exportPagesToPdf,
  generateMockPage,
  getDefaultFilename,
  interleavePages,
} from './utils/scanner';
import { CameraView } from './components/CameraView';
import { ReviewView } from './components/ReviewView';
import { ConfirmDialog } from './components/ConfirmDialog';

function formatCameraLabel(label: string, index: number): string {
  const trimmed = label.trim();
  if (!trimmed) return `Camera ${index + 1}`;

  const androidMatch = trimmed.match(
    /^camera2?\s+(\d+),\s*facing\s+(back|front)/i
  );
  if (androidMatch) {
    const facing =
      androidMatch[2][0].toUpperCase() + androidMatch[2].slice(1).toLowerCase();
    return `${facing} (${androidMatch[1]})`;
  }

  return trimmed.replace(/\s+Camera$/i, '');
}

function padPage(num: number): string {
  return String(num).padStart(2, '0');
}

export default function App() {
  const [view, setView] = useState<AppView>('camera');
  const [mode, setMode] = useState<ScanMode>('alternate');
  const [pass, setPass] = useState<ScanPass>('odd');
  const [reverseEven, setReverseEven] = useState<boolean>(false);
  const [docFilter, setDocFilter] = useState<boolean>(true);
  const [lossless, setLossless] = useState<boolean>(false);

  const [standardPages, setStandardPages] = useState<ScannedPage[]>([]);
  const [oddPages, setOddPages] = useState<ScannedPage[]>([]);
  const [evenPages, setEvenPages] = useState<ScannedPage[]>([]);
  const [manualOrder, setManualOrder] = useState<ScannedPage[] | null>(null);

  const [retakeId, setRetakeId] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>(getDefaultFilename);
  const [flash, setFlash] = useState<boolean>(false);
  const [flashKey, setFlashKey] = useState<number>(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [cameraMenuOpen, setCameraMenuOpen] = useState<boolean>(false);
  const [clearDialogOpen, setClearDialogOpen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const formattedCameras = useMemo(
    () =>
      cameras.map((cam, idx) => ({
        deviceId: cam.deviceId,
        label: formatCameraLabel(cam.label, idx),
      })),
    [cameras]
  );

  const currentCameraId = selectedDeviceId ?? activeDeviceId;
  const currentCameraLabel =
    formattedCameras.find((c) => c.deviceId === currentCameraId)?.label ??
    'Switch Camera';

  const stitchedPages = useMemo(() => {
    if (mode === 'standard') return standardPages;
    if (manualOrder) return manualOrder;
    return interleavePages(oddPages, evenPages, reverseEven);
  }, [mode, standardPages, oddPages, evenPages, reverseEven, manualOrder]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const refreshCameras = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter(
        (d) => d.kind === 'videoinput' && d.deviceId
      );
      setCameras(videoInputs);
    } catch {
      // Ignore enumeration errors
    }
  }, []);

  useEffect(() => {
    if (view !== 'camera') {
      setCameraMenuOpen(false);
      stopCamera();
      return;
    }

    let cancelled = false;

    async function startCamera() {
      stopCamera();
      setCameraError(null);
      setCameraReady(false);

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Camera API unavailable. Open over HTTPS or use Upload / Simulate below.'
        );
        return;
      }

      const videoConstraints: MediaTrackConstraints = selectedDeviceId
        ? {
            deviceId: { exact: selectedDeviceId },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          }
        : {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const trackDeviceId =
          stream.getVideoTracks()[0]?.getSettings().deviceId ?? null;
        setActiveDeviceId(trackDeviceId);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          if (cancelled) return;
          setCameraReady(true);
        }

        if (cancelled) return;
        await refreshCameras();
      } catch (err) {
        if (!cancelled) {
          if (selectedDeviceId) {
            setSelectedDeviceId(null);
            return;
          }
          const msg =
            err instanceof Error ? err.message : 'Camera permission denied';
          setCameraError(
            `${msg}. Ensure HTTPS is enabled or use Upload / Simulate.`
          );
        }
      }
    }

    void startCamera();

    const handleDeviceChange = () => {
      void refreshCameras();
    };
    navigator.mediaDevices?.addEventListener?.(
      'devicechange',
      handleDeviceChange
    );

    return () => {
      cancelled = true;
      navigator.mediaDevices?.removeEventListener?.(
        'devicechange',
        handleDeviceChange
      );
      stopCamera();
    };
  }, [view, selectedDeviceId, stopCamera, refreshCameras]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  function triggerFlash() {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    setFlashKey((k) => k + 1);
    setFlash(true);
    flashTimerRef.current = window.setTimeout(() => {
      setFlash(false);
      flashTimerRef.current = null;
    }, 180);
  }

  function commitCapturedImage(captured: {
    dataUrl: string;
    width: number;
    height: number;
  }) {
    triggerFlash();

    if (retakeId) {
      const replaceById = (list: ScannedPage[]) =>
        list.map((p) =>
          p.id === retakeId
            ? { ...p, ...captured, filtered: docFilter, createdAt: Date.now() }
            : p
        );

      setStandardPages(replaceById);
      setOddPages(replaceById);
      setEvenPages(replaceById);
      setManualOrder((prev) => (prev ? replaceById(prev) : null));
      setRetakeId(null);
      setView('review');
      return;
    }

    const newPage: ScannedPage = {
      id: crypto.randomUUID(),
      dataUrl: captured.dataUrl,
      width: captured.width,
      height: captured.height,
      source: mode === 'standard' ? 'standard' : pass,
      filtered: docFilter,
      createdAt: Date.now(),
    };

    if (mode === 'standard') {
      setStandardPages((prev) => [...prev, newPage]);
    } else {
      setManualOrder(null);
      if (pass === 'odd') {
        setOddPages((prev) => [...prev, newPage]);
      } else {
        setEvenPages((prev) => [...prev, newPage]);
      }
    }
  }

  function handleCameraCapture() {
    if (!videoRef.current || !cameraReady) return;
    const captured = captureFromVideo(videoRef.current, docFilter, lossless);
    commitCapturedImage(captured);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const captured = await captureFromFile(file, docFilter, lossless);
      commitCapturedImage(captured);
    } catch (err) {
      console.error(err);
    } finally {
      e.target.value = '';
    }
  }

  const nextPageLabel = (() => {
    if (retakeId) {
      const idx = stitchedPages.findIndex((p) => p.id === retakeId);
      return `Retaking Page ${idx >= 0 ? padPage(idx + 1) : '??'}`;
    }
    if (mode === 'standard') {
      return `Page ${padPage(standardPages.length + 1)}`;
    }
    if (pass === 'odd') {
      return `Odd · Page ${padPage(oddPages.length * 2 + 1)}`;
    }
    if (reverseEven) {
      const estPage = Math.max(2, (oddPages.length - evenPages.length) * 2);
      return `Even (Rev) · Page ${padPage(estPage)}`;
    }
    return `Even · Page ${padPage((evenPages.length + 1) * 2)}`;
  })();

  function handleSimulateCapture() {
    const captured = generateMockPage(nextPageLabel, docFilter, lossless);
    commitCapturedImage(captured);
  }

  function handleDeletePage(id: string) {
    setStandardPages((prev) => prev.filter((p) => p.id !== id));
    setOddPages((prev) => prev.filter((p) => p.id !== id));
    setEvenPages((prev) => prev.filter((p) => p.id !== id));
    setManualOrder((prev) => (prev ? prev.filter((p) => p.id !== id) : null));
  }

  function handleMovePage(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= stitchedPages.length) return;

    const updated = [...stitchedPages];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    if (mode === 'standard') {
      setStandardPages(updated);
    } else {
      setManualOrder(updated);
    }
  }

  function handleStartRetake(id: string) {
    setRetakeId(id);
    setView('camera');
  }

  function handleConfirmClearAll() {
    setStandardPages([]);
    setOddPages([]);
    setEvenPages([]);
    setManualOrder(null);
    setPass('odd');
    setRetakeId(null);
  }

  function handleExportPdf() {
    if (stitchedPages.length === 0) return;
    setIsExporting(true);
    setTimeout(() => {
      try {
        exportPagesToPdf(stitchedPages, filename, lossless);
      } finally {
        setIsExporting(false);
      }
    }, 50);
  }

  return (
    <>
      {/* Hidden file input fallback */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />

      {view === 'camera' && (
        <CameraView
          videoRef={videoRef}
          mode={mode}
          pass={pass}
          reverseEven={reverseEven}
          docFilter={docFilter}
          lossless={lossless}
          retakeId={retakeId}
          flash={flash}
          flashKey={flashKey}
          cameraReady={cameraReady}
          cameraError={cameraError}
          cameras={formattedCameras}
          currentCameraId={currentCameraId}
          currentCameraLabel={currentCameraLabel}
          cameraMenuOpen={cameraMenuOpen}
          oddCount={oddPages.length}
          evenCount={evenPages.length}
          stitchedPages={stitchedPages}
          nextPageLabel={nextPageLabel}
          onModeChange={setMode}
          onPassChange={setPass}
          onToggleReverseEven={() => setReverseEven((r) => !r)}
          onToggleDocFilter={() => setDocFilter((f) => !f)}
          onToggleLossless={() => setLossless((l) => !l)}
          onCancelRetake={() => {
            setRetakeId(null);
            setView('review');
          }}
          onToggleCameraMenu={() => setCameraMenuOpen((open) => !open)}
          onCloseCameraMenu={() => setCameraMenuOpen(false)}
          onSelectCamera={(deviceId) => {
            setCameraMenuOpen(false);
            if (deviceId !== currentCameraId) {
              setSelectedDeviceId(deviceId);
            }
          }}
          onCapture={handleCameraCapture}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onSimulate={handleSimulateCapture}
          onOpenReview={() => setView('review')}
        />
      )}

      {view === 'review' && (
        <ReviewView
          mode={mode}
          oddCount={oddPages.length}
          evenCount={evenPages.length}
          reverseEven={reverseEven}
          hasManualOrder={manualOrder !== null}
          stitchedPages={stitchedPages}
          filename={filename}
          lossless={lossless}
          isExporting={isExporting}
          onBackToCamera={() => setView('camera')}
          onRequestClearAll={() => {
            if (stitchedPages.length > 0) setClearDialogOpen(true);
          }}
          onResetAutoStitch={() => setManualOrder(null)}
          onToggleReverseEven={() => {
            setManualOrder(null);
            setReverseEven((r) => !r);
          }}
          onScanEvenPass={() => {
            setPass('even');
            setView('camera');
          }}
          onMovePage={handleMovePage}
          onRetakePage={handleStartRetake}
          onDeletePage={handleDeletePage}
          onFilenameChange={setFilename}
          onToggleLossless={() => setLossless((l) => !l)}
          onExportPdf={handleExportPdf}
        />
      )}

      <ConfirmDialog
        open={clearDialogOpen}
        title="Clear all scanned pages?"
        description="This will remove all captured pages from your current session. Exported PDFs are unaffected."
        confirmLabel="Clear All"
        cancelLabel="Keep Pages"
        onConfirm={handleConfirmClearAll}
        onClose={() => setClearDialogOpen(false)}
      />
    </>
  );
}

import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import { scanPlant } from '../api/floradex';
import { DexStatus, ScanResponse } from '../types/plant';
import { convertSourceToJpeg, toSmallJpegDataUrl } from '../utils/image';
import { CachedPlantScanData } from '../utils/scanCache';
import { AnkurAvatar } from './AnkurAvatar';
import { MoreInfoAccordion } from './MoreInfoAccordion';
import { PlantCardContent } from './PlantCardContent';
import { PlantNetMatchesSection } from './PlantNetMatchesSection';

interface ScanViewProps {
  deviceId: string;
  onDexChanged: () => Promise<void> | void;
  onPlantScanned: (plantId: number, data: CachedPlantScanData) => void;
  onGoToDex: () => void;
}

export function ScanView({
  deviceId,
  onDexChanged,
  onPlantScanned,
  onGoToDex,
}: ScanViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanResponse | null>(null);
  const [currentDexStatus, setCurrentDexStatus] = useState<DexStatus | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
    };
  }, []);

  const showResult = useCallback(
    async (data: ScanResponse, photo: string | null) => {
      let smallPhoto: string | undefined;
      if (photo) {
        try {
          smallPhoto = await toSmallJpegDataUrl(photo, 600);
        } catch {
          smallPhoto = photo.startsWith('data:image/') ? photo : undefined;
        }
      }

      if (smallPhoto) {
        setCapturedPreviewUrl(smallPhoto);
      }

      setScanResult(data);
      setCurrentDexStatus(data.dex_status);

      if (data.result === 'found' && data.plant) {
        onPlantScanned(data.plant.id, {
          imageDataUrl: smallPhoto,
          moreInfo: data.more_info,
        });
        await onDexChanged();
      }
    },
    [onDexChanged, onPlantScanned]
  );

  const sendPhotoToScan = useCallback(
    async (source: File | HTMLVideoElement) => {
      let previewUrl: string | null = null;
      setIsAnalyzing(true);
      setScanError(null);
      setScanResult(null);
      setCurrentDexStatus(null);

      try {
        const converted = await convertSourceToJpeg(source);
        previewUrl = converted.previewUrl;
        setCapturedPreviewUrl(previewUrl);
        if (source instanceof HTMLVideoElement) {
          stopCamera();
        }

        const [data, photoDataUrl] = await Promise.all([
          scanPlant(converted.blob, deviceId),
          toSmallJpegDataUrl(converted.blob, 600).catch(() => null),
        ]);

        await showResult(data, photoDataUrl);
      } catch (err: unknown) {
        if (source instanceof HTMLVideoElement) {
          stopCamera();
        }
        setScanError(
          err instanceof Error
            ? err.message
            : 'Could not reach the FloraDex server. Please try again.'
        );
      } finally {
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
        setIsAnalyzing(false);
      }
    },
    [deviceId, showResult, stopCamera]
  );

  const openFilePicker = (useCameraCapture: boolean) => {
    stopCamera();
    const input = fileInputRef.current;
    if (!input) return;

    input.value = '';
    if (useCameraCapture) {
      input.setAttribute('capture', 'environment');
    } else {
      input.removeAttribute('capture');
    }
    input.click();
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    setScanError(null);
    setScanResult(null);
    setCurrentDexStatus(null);
    setCapturedPreviewUrl(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      openFilePicker(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError(
        'Camera permission was denied or unavailable. Allow camera access or use Upload Photo.'
      );
    }
  };

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video) return;
    await sendPhotoToScan(video);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    stopCamera();
    await sendPhotoToScan(file);
  };

  const handleReset = () => {
    stopCamera();
    setCameraError(null);
    setCapturedPreviewUrl(null);
    setScanResult(null);
    setCurrentDexStatus(null);
    setScanError(null);
  };

  const handleUnlocked = async (newStatus: DexStatus) => {
    setCurrentDexStatus(newStatus);
    await onDexChanged();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Scanner Frame Column */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        <article className="jungle-glass-card rounded-[24px] p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold tracking-widest uppercase text-jungle-gold">
                AI Field Lens
              </span>
              <h1 className="font-headline text-[24px] leading-[30px] font-bold text-jungle-text">
                Plant Scanner
              </h1>
              <p className="text-[13px] text-jungle-muted">
                Click a live photo with your camera or upload a plant picture for Ankur to inspect.
              </p>
            </div>
            {(capturedPreviewUrl || cameraActive) && (
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-jungle-bg/70 border border-jungle-border text-jungle-text text-[13px] font-bold hover:border-jungle-border-gold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Viewfinder / Preview Box */}
          <div className="relative aspect-square w-full max-h-[360px] rounded-2xl overflow-hidden bg-jungle-bg/75 flex items-center justify-center border border-dashed border-jungle-border">
            {cameraActive ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-6 border-2 border-jungle-gold-light/70 rounded-2xl" />
              </>
            ) : capturedPreviewUrl ? (
              <img
                src={capturedPreviewUrl}
                alt="Plant being scanned"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-6 text-center gap-3">
                <span className="w-16 h-16 rounded-full bg-jungle-surface-soft border border-jungle-border-gold/50 text-jungle-gold-light flex items-center justify-center">
                  <span
                    className="material-symbols-outlined text-[32px] material-symbols-filled"
                    aria-hidden="true"
                  >
                    center_focus_strong
                  </span>
                </span>
                <p className="font-headline text-[18px] font-bold text-jungle-text">
                  Ready to spot a leaf or flower?
                </p>
                <p className="text-[13px] text-jungle-muted max-w-xs">
                  Tap Click Photo to open your live camera, or upload a picture from your gallery!
                </p>
              </div>
            )}

            {isAnalyzing && (
              <div className="absolute inset-0 bg-jungle-bg/90 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-6 text-center">
                <AnkurAvatar className="w-20 h-20 rounded-2xl shadow-md animate-bounce border border-jungle-border-gold" />
                <p className="font-headline text-[18px] font-bold text-jungle-gold-light">
                  Ankur is taking a closer look...
                </p>
                <p className="text-[13px] text-jungle-muted max-w-xs">
                  Checking leaf shapes and FloraDex matches. The first scan can be slow while the server wakes up.
                </p>
              </div>
            )}
          </div>

          {cameraError && (
            <p className="rounded-xl bg-jungle-gold/15 border border-jungle-border-gold text-jungle-gold-light px-4 py-3 text-[13px] font-bold">
              {cameraError}
            </p>
          )}

          {/* Shared File Input for Gallery Upload / Camera Fallback */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {cameraActive ? (
              <button
                type="button"
                onClick={handleCaptureFrame}
                disabled={isAnalyzing}
                className="sm:col-span-2 min-h-[50px] px-5 py-3 rounded-xl jungle-gold-btn font-title text-[15px] font-extrabold tracking-wider uppercase flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined material-symbols-filled" aria-hidden="true">
                  photo_camera
                </span>
                <span>Take Photo</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={startLiveCamera}
                  disabled={isAnalyzing}
                  className="min-h-[48px] px-4 py-3 rounded-xl jungle-gold-btn font-title text-[14px] font-extrabold tracking-wider uppercase flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined material-symbols-filled" aria-hidden="true">
                    photo_camera
                  </span>
                  <span>Click Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => openFilePicker(false)}
                  disabled={isAnalyzing}
                  className="min-h-[48px] px-4 py-3 rounded-xl bg-jungle-surface-soft border border-jungle-border text-jungle-text font-title text-[14px] font-bold flex items-center justify-center gap-2 hover:border-jungle-border-gold active:scale-[0.98] transition-all disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-jungle-sage" aria-hidden="true">
                    upload_file
                  </span>
                  <span>Upload Photo</span>
                </button>
              </>
            )}
          </div>
        </article>
      </div>

      {/* Results & Ankur Discovery Column */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {scanError && (
          <article className="rounded-[24px] bg-jungle-coral-bg border border-jungle-coral/40 text-jungle-text p-5 shadow-md flex items-start gap-4">
            <span className="w-10 h-10 rounded-full bg-jungle-coral/25 text-jungle-coral flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined" aria-hidden="true">
                error
              </span>
            </span>
            <div className="flex flex-col gap-2">
              <h2 className="font-title text-[16px] font-bold">Server Error</h2>
              <p className="text-[14px] text-jungle-muted leading-relaxed">{scanError}</p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-1 min-h-[40px] px-4 py-2 rounded-xl bg-jungle-card border border-jungle-border-gold text-jungle-gold-light font-title text-[13px] font-bold self-start cursor-pointer"
              >
                Try Again
              </button>
            </div>
          </article>
        )}

        {!scanResult && !scanError && (
          <article className="jungle-glass-card rounded-[24px] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <AnkurAvatar className="w-16 h-16 rounded-2xl border border-jungle-border" />
              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] font-bold tracking-widest uppercase text-jungle-gold">
                  Explorer Field Tips
                </span>
                <h2 className="font-headline text-[20px] leading-[26px] font-bold text-jungle-text">
                  How to get a great scan
                </h2>
              </div>
            </div>
            <ul className="flex flex-col gap-3 text-[14px] text-jungle-muted">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-jungle-emerald/25 text-jungle-sage flex items-center justify-center shrink-0 text-[12px] font-extrabold">
                  1
                </span>
                <span>Get close enough to clearly show the leaves, stems, or flower petals.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-jungle-emerald/25 text-jungle-sage flex items-center justify-center shrink-0 text-[12px] font-extrabold">
                  2
                </span>
                <span>Good daylight helps Ankur spot tiny details accurately.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-jungle-gold/20 text-jungle-gold-light flex items-center justify-center shrink-0 text-[12px] font-extrabold">
                  3
                </span>
                <span>Keep hands safe — look with your eyes, never taste wild plants!</span>
              </li>
            </ul>
          </article>
        )}

        {scanResult && scanResult.result === 'low_confidence' && (
          <article className="jungle-glass-card rounded-[24px] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <AnkurAvatar className="w-16 h-16 rounded-2xl border border-jungle-border" />
              <div>
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-jungle-gold">
                  Low Confidence ({Math.round(scanResult.confidence * 100)}%)
                </span>
                <h2 className="font-headline text-[20px] font-bold text-jungle-text">
                  Hmm, that photo is a little blurry!
                </h2>
              </div>
            </div>
            <p className="text-[14px] text-jungle-muted leading-relaxed">
              Ankur couldn&apos;t get a clear match. Try moving closer in bright light so the leaves or flowers fill the frame!
            </p>
            <PlantNetMatchesSection matches={scanResult.plantnet} />
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-5 py-2.5 rounded-xl jungle-gold-btn font-title text-[14px] font-extrabold uppercase self-start cursor-pointer"
            >
              Try Another Photo
            </button>
          </article>
        )}

        {scanResult && scanResult.result === 'not_in_dex' && (
          <article className="jungle-glass-card rounded-[24px] p-6 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <AnkurAvatar className="w-16 h-16 rounded-2xl border border-jungle-border" />
              <div>
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-jungle-sage">
                  Not in FloraDex Yet
                </span>
                <h2 className="font-headline text-[20px] font-bold text-jungle-text">
                  Cool plant, but it&apos;s not in our Dex!
                </h2>
              </div>
            </div>
            <p className="text-[14px] text-jungle-muted leading-relaxed">
              Check the hints in My Dex to see which local plants you can hunt for next!
            </p>
            <PlantNetMatchesSection matches={scanResult.plantnet} />
            {scanResult.more_info && (
              <MoreInfoAccordion moreInfo={scanResult.more_info} />
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onGoToDex}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-jungle-surface-soft border border-jungle-border text-jungle-text font-title text-[14px] font-bold hover:border-jungle-border-gold cursor-pointer"
              >
                See My Dex Hints
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[44px] px-5 py-2.5 rounded-xl jungle-gold-btn font-title text-[14px] font-extrabold uppercase cursor-pointer"
              >
                Scan Another
              </button>
            </div>
          </article>
        )}

        {scanResult && scanResult.result === 'found' && scanResult.plant && (
          <article className="jungle-glass-card rounded-[24px] p-6 flex flex-col gap-5">
            <PlantCardContent
              deviceId={deviceId}
              plant={scanResult.plant}
              dexStatus={currentDexStatus ?? scanResult.dex_status ?? 'seen'}
              onUnlocked={handleUnlocked}
            />

            {scanResult.more_info && (
              <MoreInfoAccordion moreInfo={scanResult.more_info} />
            )}

            <PlantNetMatchesSection matches={scanResult.plantnet} />

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-jungle-border/60">
              <button
                type="button"
                onClick={onGoToDex}
                className="flex-1 min-h-[48px] px-5 py-3 rounded-xl jungle-gold-btn font-title text-[14px] font-extrabold uppercase flex items-center justify-center gap-2 hover:brightness-105 cursor-pointer"
              >
                <span className="material-symbols-outlined material-symbols-filled" aria-hidden="true">
                  menu_book
                </span>
                <span>Open My Dex</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-jungle-bg/70 border border-jungle-border text-jungle-text font-title text-[14px] font-bold hover:border-jungle-border-gold cursor-pointer whitespace-nowrap"
              >
                Scan Another
              </button>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}

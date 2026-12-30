import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, ImageUp, QrCode, X } from 'lucide-react';
import { isValidUpiId } from '../types/esports';

export interface ScannedQrData {
  raw: string;
  upiId?: string;
  amount?: number;
  reference?: string;
  merchantName?: string;
  kind: 'upi_payment' | 'upi_id' | 'reference';
}

export function parseQrPayload(rawText: string): ScannedQrData {
  const raw = rawText.trim();
  const lower = raw.toLowerCase();

  if (
    lower.startsWith('upi://pay') ||
    lower.startsWith('phonepe://pay') ||
    lower.startsWith('tez://upi/pay') ||
    lower.startsWith('paytmmp://pay')
  ) {
    try {
      const queryStart = raw.indexOf('?');
      const params = new URLSearchParams(queryStart >= 0 ? raw.slice(queryStart + 1) : '');
      const pa = (params.get('pa') || '').trim();
      const amRaw = (params.get('am') || '').trim();
      const tr = (params.get('tr') || params.get('tid') || '').trim();
      const pn = (params.get('pn') || '').trim();
      const parsedAmt = Number(amRaw);

      return {
        raw,
        upiId: pa && isValidUpiId(pa) ? pa : undefined,
        amount:
          amRaw && Number.isFinite(parsedAmt) && parsedAmt >= 1
            ? Math.min(100000, Math.round(parsedAmt))
            : undefined,
        reference: tr || undefined,
        merchantName: pn || undefined,
        kind: 'upi_payment',
      };
    } catch {
      return { raw, kind: 'reference' };
    }
  }

  if (isValidUpiId(raw)) {
    return { raw, upiId: raw, kind: 'upi_id' };
  }

  return { raw, reference: raw.slice(0, 100), kind: 'reference' };
}

interface QrScannerModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onScan: (data: ScannedQrData) => void;
}

export function QrScannerModal({
  open,
  title = 'Scan Payment QR Code',
  subtitle = 'Point your camera at a UPI, payment order, or reference QR code — or upload a QR image.',
  onClose,
  onScan,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const handledRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [errorText, setErrorText] = useState('');
  const [decodingImage, setDecodingImage] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleDecoded = useCallback(
    (decodedText: string) => {
      if (handledRef.current) return;
      const trimmed = decodedText.trim();
      if (!trimmed) return;
      handledRef.current = true;
      stopCamera();
      onScan(parseQrPayload(trimmed));
      onClose();
    },
    [onClose, onScan, stopCamera]
  );

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    handledRef.current = false;
    setErrorText('');
    setCameraState('starting');

    let cancelled = false;

    const scanLoop = () => {
      if (cancelled || handledRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState >= video.HAVE_ENOUGH_DATA) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (vw > 0 && vh > 0) {
          canvas.width = vw;
          canvas.height = vh;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, vw, vh);
            const imageData = ctx.getImageData(0, 0, vw, vh);
            const result = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'attemptBoth',
            });
            if (result?.data) {
              handleDecoded(result.data);
              return;
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(scanLoop);
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        if (!cancelled) {
          setCameraState('error');
          setErrorText(
            'Live camera is not available on this device/browser. Please upload a QR image below.'
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('active');
        rafRef.current = requestAnimationFrame(scanLoop);
      } catch (err) {
        if (!cancelled) {
          setCameraState('error');
          const msg =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Camera permission denied. Allow camera access in browser settings or upload a QR image below.'
              : 'Unable to start camera. You can still upload a QR screenshot or image below.';
          setErrorText(msg);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, stopCamera, handleDecoded]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorText('');
    setDecodingImage(true);
    try {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Could not read the selected image.'));
          img.src = objectUrl;
        });

        const canvas = document.createElement('canvas');
        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('Unable to process image.');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const result = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });

        if (!result?.data) {
          setErrorText('No QR code detected in that image. Try a clearer, cropped QR screenshot.');
          return;
        }
        handleDecoded(result.data);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Failed to scan QR image.');
    } finally {
      setDecodingImage(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
    >
      <div className="w-full max-w-md max-h-[90svh] overflow-y-auto overscroll-contain bg-white border-2 border-green-200 rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-green-50 border border-green-200 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5 text-green-700" />
            </div>
            <div className="min-w-0">
              <h3
                id="qr-scanner-title"
                className="font-display text-xl font-extrabold text-slate-900 leading-tight truncate"
              >
                {title}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close QR scanner"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-50 border border-slate-200 hover:border-green-600 text-slate-900 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="relative aspect-square w-full max-w-[320px] mx-auto rounded-2xl overflow-hidden bg-slate-900 border-2 border-green-300 flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover ${cameraState === 'active' ? 'block' : 'hidden'}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {cameraState === 'active' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="relative w-52 h-52">
                <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-green-400 rounded-tl-lg" />
                <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-green-400 rounded-tr-lg" />
                <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-green-400 rounded-bl-lg" />
                <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-green-400 rounded-br-lg" />
              </div>
            </div>
          )}

          {cameraState === 'starting' && (
            <div className="p-5 text-center space-y-2 text-emerald-800">
              <Camera className="w-8 h-8 mx-auto text-green-700" />
              <p className="text-xs font-semibold">Starting camera...</p>
            </div>
          )}

          {cameraState === 'error' && (
            <div className="p-5 text-center space-y-2 text-emerald-800">
              <CameraOff className="w-8 h-8 mx-auto text-amber-600" />
              <p className="text-xs font-semibold">Camera unavailable</p>
              <p className="text-[11px] text-emerald-700">
                Use the upload button below to scan a QR screenshot from your gallery.
              </p>
            </div>
          )}
        </div>

        {errorText && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            {errorText}
          </div>
        )}

        {/* Gallery Image Upload Fallback */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />

        <div className="space-y-2">
          <button
            type="button"
            disabled={decodingImage}
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <ImageUp className="w-4 h-4" />
            <span>{decodingImage ? 'Reading QR Image...' : 'Upload QR Image from Gallery'}</span>
          </button>

          <p className="text-[11px] text-center text-slate-500">
            Supports UPI payment QRs, PhonePe/GPay/Paytm QRs, and order reference QRs.
          </p>
        </div>
      </div>
    </div>
  );
}

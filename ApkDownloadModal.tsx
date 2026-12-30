import {
  CheckCircle2,
  Download,
  ExternalLink,
  Share,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ASSETS, AppRewardConfig, isValidHttpsUrl } from '../types/esports';
import { ResilientImage } from './ResilientImage';

interface ApkDownloadModalProps {
  open: boolean;
  onClose: () => void;
  rewardConfig: AppRewardConfig;
}

export function ApkDownloadModal({
  open,
  onClose,
  rewardConfig,
}: ApkDownloadModalProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  const rawUrl = (rewardConfig.apkDownloadUrl || '').trim();
  const hasValidApkUrl = Boolean(rawUrl && isValidHttpsUrl(rawUrl));
  const versionLabel = (rewardConfig.apkVersion || 'v1.0.0').trim() || 'v1.0.0';

  const handleInstallClick = async () => {
    await install();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apk-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90svh] overflow-y-auto overscroll-contain bg-white border border-slate-200 rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-br from-white via-white to-amber-50 px-6 pt-5 pb-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ResilientImage
              src={ASSETS.appLogo}
              alt="Legend's eSports"
              className="w-12 h-12 rounded-2xl object-cover border-2 border-green-500 shrink-0 shadow-sm"
              fallbackLabel="LE"
            />
            <div className="min-w-0">
              <h2
                id="apk-modal-title"
                className="font-display text-2xl font-extrabold text-slate-900 leading-tight truncate"
              >
                Download App
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <span>Legend&apos;s eSports</span>
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-green-100 text-green-700">
                  {versionLabel}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-green-600 text-slate-500 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Option 1: Real Hosted Android APK Download */}
          {hasValidApkUrl ? (
            <div className="rounded-2xl bg-slate-50 border border-green-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Smartphone className="w-4 h-4 text-green-700" />
                <span>Android APK ({versionLabel})</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Download the official Android APK file hosted by Legend&apos;s eSports and tap it to install on your phone.
              </p>
              <a
                href={rawUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="w-full min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm shadow-green-500/15"
              >
                <Download className="w-4 h-4" />
                <span>Download APK ({versionLabel})</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Smartphone className="w-4 h-4 text-green-700" />
                <span>Direct Android APK File</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                A hosted <span className="font-mono font-semibold text-slate-900">.apk</span> link hasn&apos;t been added yet. Use instant app install below, or add your HTTPS APK link in <strong>Super Admin → Rewards &amp; Compliance</strong>.
              </p>
            </div>
          )}

          {/* Option 2: Instant App Install (Home Screen / PWA) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                Instant Mobile App Install
              </span>
              {isInstalled && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  Installed
                </span>
              )}
            </div>

            {isInstalled ? (
              <p className="text-xs text-green-700 font-medium">
                Legend&apos;s eSports is already installed on your device.
              </p>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={handleInstallClick}
                className="w-full min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-green-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Install App Now
              </button>
            ) : isIOS ? (
              <div className="text-xs text-slate-500 space-y-1.5 leading-relaxed">
                <p className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-900">1.</span>
                  Tap the <Share className="w-3.5 h-3.5 text-green-700 inline" /> <strong>Share</strong> button in Safari.
                </p>
                <p>
                  <span className="font-bold text-slate-900">2.</span> Scroll down and tap{' '}
                  <strong>Add to Home Screen</strong>.
                </p>
              </div>
            ) : (
              <div className="text-xs text-slate-500 space-y-1.5 leading-relaxed">
                <p>
                  <span className="font-bold text-slate-900">1.</span> Open this app in Chrome on Android.
                </p>
                <p>
                  <span className="font-bold text-slate-900">2.</span> Tap the <strong>⋮ Menu</strong> (top right) and select{' '}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-green-700" />
            <span>Official Free Fire MAX Tournament Arena</span>
          </div>
        </div>
      </div>
    </div>
  );
}

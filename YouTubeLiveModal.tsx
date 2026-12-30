import { ExternalLink, Play, Radio, ShieldCheck, X, Youtube } from 'lucide-react';
import { AppRewardConfig, isValidHttpsUrl } from '../types/esports';

interface YouTubeLiveModalProps {
  open: boolean;
  onClose: () => void;
  rewardConfig: AppRewardConfig;
}

function extractYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '').trim();
      if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}`;
      }
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const watchId = parsed.searchParams.get('v');
      if (watchId && /^[a-zA-Z0-9_-]{11}$/.test(watchId)) {
        return `https://www.youtube-nocookie.com/embed/${watchId}`;
      }
      const liveMatch = parsed.pathname.match(/^\/live\/([a-zA-Z0-9_-]{11})/);
      if (liveMatch) {
        return `https://www.youtube-nocookie.com/embed/${liveMatch[1]}`;
      }
      const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})/);
      if (embedMatch) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function YouTubeLiveModal({
  open,
  onClose,
  rewardConfig,
}: YouTubeLiveModalProps) {
  if (!open) return null;

  const rawUrl = (rewardConfig.youtubeLiveUrl || '').trim();
  const hasValidUrl = Boolean(rawUrl && isValidHttpsUrl(rawUrl));
  const embedUrl = hasValidUrl ? extractYouTubeEmbedUrl(rawUrl) : null;
  const label = (rewardConfig.youtubeLiveLabel || 'LIVE STREAM').trim() || 'LIVE STREAM';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="youtube-live-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90svh] overflow-y-auto overscroll-contain bg-white border-2 border-red-200 rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-br from-white via-white to-red-50 px-6 pt-5 pb-4 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Youtube className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2
                id="youtube-live-modal-title"
                className="font-display text-2xl font-extrabold text-slate-900 leading-tight truncate"
              >
                YouTube Live
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <span>Legend&apos;s eSports Official</span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 uppercase">
                  <Radio className="w-2.5 h-2.5" />
                  {label}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close YouTube Live modal"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 hover:border-red-500 text-slate-500 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {embedUrl && (
            <div className="w-full aspect-video rounded-2xl overflow-hidden border border-slate-200 bg-slate-950">
              <iframe
                src={embedUrl}
                title="Legend's eSports YouTube Live"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          )}

          {hasValidUrl ? (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Play className="w-4 h-4 text-red-600" />
                <span>Watch Live Free Fire MAX Tournaments</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Join our official YouTube Live stream for live match commentary, room updates,
                custom room winners, and Booyah highlights.
              </p>
              <a
                href={rawUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Youtube className="w-5 h-5" />
                <span>Open YouTube Live</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-85" />
              </a>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-center space-y-2">
              <Youtube className="w-10 h-10 text-red-600 mx-auto" />
              <p className="text-sm font-bold text-slate-900">
                YouTube Live Stream Coming Soon
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Official live stream link abhi set nahi hua hai. Admin apna YouTube Live ya channel
                link <strong>Super Admin → Rewards &amp; Compliance</strong> me add kar sakte hain.
              </p>
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-green-700" />
            <span>Official Legend&apos;s eSports Live Broadcast</span>
          </div>
        </div>
      </div>
    </div>
  );
}

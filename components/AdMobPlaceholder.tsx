import { MonitorPlay } from 'lucide-react';
import { AppRewardConfig } from '../types/esports';

interface AdMobPlaceholderProps {
  rewardConfig: AppRewardConfig;
  variant?: 'banner' | 'interstitial';
}

export function AdMobPlaceholder({
  rewardConfig,
  variant = 'banner',
}: AdMobPlaceholderProps) {
  if (!rewardConfig.adMobEnabled) return null;

  const unitId =
    variant === 'interstitial'
      ? rewardConfig.adMobInterstitialUnitId || 'ca-app-pub-3940256099942544/1033173712'
      : rewardConfig.adMobBannerUnitId || 'ca-app-pub-3940256099942544/6300978111';

  return (
    <aside
      aria-label={`AdMob ${variant} slot`}
      className="bg-white border border-dashed border-green-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
          <MonitorPlay className="w-5 h-5 text-green-700" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-800">
              Android AdMob {variant === 'interstitial' ? 'Interstitial Slot' : 'Banner Slot'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Free-to-Play Arena Support</span>
          </div>
          <p className="text-xs font-mono text-slate-500 truncate mt-0.5">{unitId}</p>
        </div>
      </div>

      <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
        {variant === 'interstitial' ? 'Match Exit Ad Slot' : '320×50 / 728×90 Ad Space'}
      </span>
    </aside>
  );
}

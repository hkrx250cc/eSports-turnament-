import { ExternalLink, Megaphone } from 'lucide-react';
import { Sponsorship } from '../types/esports';

interface SponsorBannerProps {
  sponsors: Sponsorship[];
  placement?: Sponsorship['placement'];
  title?: string;
}

export function SponsorBanner({
  sponsors,
  placement,
  title = 'Sponsored Partners & Community Ads',
}: SponsorBannerProps) {
  const active = sponsors.filter(
    (s) => s.isActive && (!placement || s.placement === placement)
  );

  if (active.length === 0) return null;

  return (
    <section className="space-y-3" aria-label={title}>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
          <Megaphone className="w-3.5 h-3.5 text-green-700" />
          {title}
        </span>
        <span>Free-to-Play Partner Support</span>
      </div>

      <div
        className={`grid gap-4 ${
          active.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        {active.map((s) => (
          <div
            key={s.sponsorId}
            className="bg-white border border-slate-200 hover:border-green-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-green-700">Sponsored</span>
                <span aria-hidden="true">·</span>
                <span>{s.tier}</span>
                <span aria-hidden="true">·</span>
                <span>{s.gameFocus}</span>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 truncate">
                {s.brandName}
              </h3>
              <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                {s.tagline}
              </p>
              {s.rewardPerk && (
                <p className="text-xs font-medium text-amber-700">
                  Sponsor Perk: {s.rewardPerk}
                </p>
              )}
            </div>

            <a
              href={s.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-green-50 border border-green-200 hover:bg-green-600 hover:border-green-600 text-green-700 hover:text-white font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-colors shrink-0 whitespace-nowrap"
            >
              {s.ctaLabel}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

import {
  Award,
  CheckCircle2,
  Gift,
  Lock,
  MonitorPlay,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { AppRewardConfig, REFERRAL_REWARD_COINS, Sponsorship } from '../types/esports';
import { AdMobPlaceholder } from './AdMobPlaceholder';
import { SponsorBanner } from './SponsorBanner';

interface EarnViewProps {
  sponsors: Sponsorship[];
  rewardConfig: AppRewardConfig;
  walletBalance: number;
  onGoPlay: () => void;
  onGoMatches: () => void;
  onGoWallet: () => void;
  onGoAccount?: () => void;
  onGoLegal: () => void;
}

export function EarnView({
  sponsors,
  rewardConfig,
  walletBalance,
  onGoPlay,
  onGoMatches,
  onGoWallet,
  onGoAccount,
  onGoLegal,
}: EarnViewProps) {
  const milestones = [
    {
      title: 'Refer 1 Player',
      desc: `Share your unique invite code with Free Fire MAX friends. Earn ${REFERRAL_REWARD_COINS} Legend Coins per verified player added.`,
      reward: `💵 ${REFERRAL_REWARD_COINS} Coins / Player`,
      cta: 'Get Referral Code',
      action: onGoAccount || onGoWallet,
      icon: Users,
    },
    {
      title: 'Join a Free Tournament',
      desc: 'Enter any open Free Fire MAX custom room with zero entry fee and get approved for a lobby slot.',
      reward: 'Verified Match Entry',
      cta: 'Browse Free Rooms',
      action: onGoPlay,
      icon: Swords,
    },
    {
      title: 'Submit Winner / Booyah Proof',
      desc: `Finish #1 in a free tournament and submit your screenshot or replay ID. Super Admin credits ${rewardConfig.freeWinnerRewardProposal} non-cash Legend Coins upon verification.`,
      reward: `${rewardConfig.freeWinnerRewardProposal} Legend Coins`,
      cta: 'My Matches & Proof',
      action: onGoMatches,
      icon: Trophy,
    },
    {
      title: 'Season Kill Leaderboard Recognition',
      desc: 'Every verified match kill increases your Season Ranking score for sponsor gear giveaways and title honors.',
      reward: 'Ranking Points & Gear',
      cta: 'Check Non-Cash Wallet',
      action: onGoWallet,
      icon: Award,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-green-700">
            Free-to-Play Non-Cash Progression
          </p>
          <h2 className="font-display text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <Gift className="w-6 h-6 text-green-700 shrink-0" />
            Earn Legend Coins &amp; Sponsor Perks
          </h2>
          <p className="text-sm text-slate-500 max-w-2xl">
            Compete in free tournaments, verify match wins, and invite friends for {REFERRAL_REWARD_COINS} coins per player. Verified ₹{rewardConfig.freeWinnerRewardProposal} winner credits land directly in your UPI-enabled wallet.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 shrink-0">
          <p className="text-[11px] text-slate-500">Your Wallet Balance</p>
          <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums flex items-center gap-1.5 mt-0.5">
            <span role="img" aria-hidden="true" className="text-xl leading-none select-none">💵</span>
            ₹{walletBalance}
          </p>
        </div>
      </div>

      {/* Ways to Earn Non-Cash Rewards */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {milestones.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-green-700" />
                  </div>
                  <span className="text-xs font-mono font-semibold text-amber-700">
                    {item.reward}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={item.action}
                className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs font-semibold transition-colors cursor-pointer"
              >
                {item.cta}
              </button>
            </div>
          );
        })}
      </section>

      {/* AdMob & Compliance Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <MonitorPlay className="w-5 h-5 text-green-700" />
              Ad-Supported Free Arena &amp; Non-Cash Policy
            </h3>
            <p className="text-xs text-slate-500">
              Android AdMob banner and match-exit ad slots fund custom rooms without player entry fees.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoLegal}
            className="min-h-[40px] px-4 rounded-xl bg-slate-50 border border-green-200 hover:border-green-600 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5 text-amber-700" />
            Compliance &amp; Terms
          </button>
        </div>
        <AdMobPlaceholder rewardConfig={rewardConfig} variant="banner" />
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
          <span className="inline-flex items-center gap-1.5 text-green-700">
            <CheckCircle2 className="w-4 h-4" />
            100% Free-to-Play Entry
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-800">
            <ShieldCheck className="w-4 h-4 text-green-700" />
            Verified UPI ID deposits &amp; withdrawals active · Paid brackets gated pending legal approval
          </span>
        </div>
      </section>

      <SponsorBanner
        sponsors={sponsors}
        title="Sponsor Challenges & Partner Giveaways"
      />
    </div>
  );
}

import { Lock, Scale, ShieldAlert } from 'lucide-react';
import { AppRewardConfig } from '../types/esports';

interface PaidLockedSectionProps {
  rewardConfig: AppRewardConfig;
  onOpenLegal: () => void;
}

export function PaidLockedSection({
  rewardConfig,
  onOpenLegal,
}: PaidLockedSectionProps) {
  return (
    <section
      aria-label="Paid tournaments locked pending legal approval"
      className="bg-white border border-amber-200 rounded-2xl p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Paid Tournaments Section · Locked Pending Legal Approval</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Proposed Paid Arena Structure (Currently Disabled)
          </h2>
          <p className="text-xs sm:text-sm text-slate-800 max-w-3xl leading-relaxed">
            {rewardConfig.legalLockReason}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenLegal}
          className="min-h-[44px] px-4 rounded-xl bg-slate-50 border border-green-200 hover:border-green-600 text-xs font-semibold text-slate-900 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Scale className="w-4 h-4 text-green-700" />
          Compliance &amp; Terms
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Proposed Entry Fee</p>
          <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">
            ₹{rewardConfig.paidEntryProposal}
          </p>
          <p className="text-xs text-slate-500 mt-1">Disabled until legal clearance</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Proposed Per Verified Kill</p>
          <p className="font-mono text-2xl font-bold text-green-700 tabular-nums mt-1">
            ₹{rewardConfig.paidPerKillProposal}
          </p>
          <p className="text-xs text-slate-500 mt-1">Subject to anti-cheat verification</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Proposed Winner Bonus</p>
          <p className="font-mono text-2xl font-bold text-green-700 tabular-nums mt-1">
            ₹{rewardConfig.paidWinnerBonusProposal}
          </p>
          <p className="text-xs text-slate-500 mt-1">Free matches propose {rewardConfig.freeWinnerRewardProposal} Legend Coins</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
          Wallet UPI deposits &amp; withdrawals are active; paid tournament brackets remain locked pending legal approval.
        </span>
        <button
          type="button"
          disabled
          className="min-h-[40px] px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Lock className="w-3.5 h-3.5" />
          {rewardConfig.paidSectionLocked ? 'Paid Matches Locked' : 'Pending Legal Sign-Off'}
        </button>
      </div>
    </section>
  );
}

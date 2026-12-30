import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Crown,
  Gamepad2,
  Gift,
  LifeBuoy,
  Link2,
  LogOut,
  Save,
  Settings,
  Shield,
  Trophy,
  Users,
  Wallet,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  applyReferralCode,
  ensureUserReferralCode,
  subscribeMyAppliedReferral,
  subscribeMyReferrals,
} from '../services/esportsService';
import {
  ASSETS,
  GameTitle,
  MatchMode,
  REFERRAL_REWARD_COINS,
  ReferralRecord,
  VALIDATION_LIMITS,
  formatTimestamp,
} from '../types/esports';
import { ResilientImage } from './ResilientImage';
import { SupportLegalSection } from './SupportAndLegalView';

interface ProfileViewProps {
  walletBalance?: number;
  onOpenWallet?: () => void;
  onOpenMatches?: () => void;
  onOpenSchedule?: () => void;
  onOpenAdmin?: () => void;
  onOpenLegalSection?: (section: SupportLegalSection) => void;
  onOpenApkDownload?: () => void;
}

type BorderTheme = 'emerald' | 'cyan' | 'purple' | 'gold';

const BORDER_OPTIONS: { id: BorderTheme; label: string; ring: string; glow: string }[] = [
  {
    id: 'emerald',
    label: 'Legend Green',
    ring: 'border-green-500',
    glow: 'shadow-md shadow-green-500/12',
  },
  {
    id: 'cyan',
    label: 'Cyber Cyan',
    ring: 'border-cyan-500',
    glow: 'shadow-[0_0_24px_rgba(34,211,238,0.65)]',
  },
  {
    id: 'purple',
    label: 'Royal Violet',
    ring: 'border-green-400',
    glow: 'shadow-[0_0_24px_rgba(192,132,252,0.65)]',
  },
  {
    id: 'gold',
    label: 'Champion Gold',
    ring: 'border-amber-400',
    glow: 'shadow-md shadow-amber-500/20',
  },
];

const BORDER_STORAGE_KEY = 'legends_esports_profile_border';

function NeonWings() {
  return (
    <svg
      viewBox="0 0 300 120"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none select-none drop-shadow-md shadow-green-500/12"
    >
      <defs>
        <linearGradient id="wingGreen" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="50%" stopColor="#16A34A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Left wing */}
      <path
        d="M115 62 C80 42, 42 20, 12 18 C32 34, 46 44, 62 50 C42 48, 28 46, 20 46 C38 60, 56 66, 76 68 C56 70, 42 74, 34 78 C58 84, 84 82, 112 76 Z"
        fill="url(#wingGreen)"
        opacity="0.9"
      />
      {/* Right wing */}
      <path
        d="M185 62 C220 42, 258 20, 288 18 C268 34, 254 44, 238 50 C258 48, 272 46, 280 46 C262 60, 244 66, 224 68 C244 70, 258 74, 266 78 C242 84, 216 82, 188 76 Z"
        fill="url(#wingGreen)"
        opacity="0.9"
      />
    </svg>
  );
}

export function ProfileView({
  walletBalance = 0,
  onOpenWallet,
  onOpenMatches,
  onOpenSchedule,
  onOpenAdmin,
  onOpenLegalSection,
  onOpenApkDownload,
}: ProfileViewProps) {
  const {
    user,
    profile,
    publicProfile,
    isSuperAdmin,
    setAuthModalOpen,
    signOutUser,
    savePlayerProfile,
    resendVerificationEmail,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [ign, setIgn] = useState('');
  const [freeFireUid, setFreeFireUid] = useState('');
  const [preferredGame, setPreferredGame] = useState<GameTitle>('Free Fire MAX');
  const [preferredMode, setPreferredMode] = useState<MatchMode>('Squad');
  const [squadName, setSquadName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Referral Program state (10 coins per referred player)
  const [myRefCode, setMyRefCode] = useState('');
  const [loadingRefCode, setLoadingRefCode] = useState(false);
  const [myReferrals, setMyReferrals] = useState<ReferralRecord[]>([]);
  const [appliedReferral, setAppliedReferral] = useState<ReferralRecord | null>(null);
  const [refInput, setRefInput] = useState('');
  const [applyingRef, setApplyingRef] = useState(false);
  const [refMsg, setRefMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);

  const [borderTheme, setBorderTheme] = useState<BorderTheme>(() => {
    try {
      const saved = localStorage.getItem(BORDER_STORAGE_KEY) as BorderTheme | null;
      return saved && BORDER_OPTIONS.some((b) => b.id === saved) ? saved : 'emerald';
    } catch {
      return 'emerald';
    }
  });

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setIgn(profile.ign);
      setFreeFireUid(profile.freeFireUid || '');
      setPreferredGame('Free Fire MAX');
      setPreferredMode(profile.preferredMode);
      setSquadName(profile.squadName || '');
      setPhone(profile.phone || '');
    } else if (user) {
      setDisplayName(user.displayName || '');
    }
  }, [profile, user]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setMyRefCode('');
      setMyReferrals([]);
      setAppliedReferral(null);
      return;
    }
    try {
      const savedRef = sessionStorage.getItem('legends_esports_pending_ref');
      if (savedRef) setRefInput((prev) => prev || savedRef);
    } catch {
      // ignore storage errors
    }

    const ignLabel = profile?.ign || user.displayName || 'Player';
    setLoadingRefCode(true);
    ensureUserReferralCode(user.uid, ignLabel)
      .then(setMyRefCode)
      .catch(() => {})
      .finally(() => setLoadingRefCode(false));

    const unsubMine = subscribeMyReferrals(user.uid, setMyReferrals);
    const unsubApplied = subscribeMyAppliedReferral(user.uid, setAppliedReferral);
    return () => {
      unsubMine();
      unsubApplied();
    };
  }, [user, profile?.ign]);

  const handleCopy = async (kind: 'code' | 'link', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setRefMsg({ type: 'err', text: 'Copy not supported in this browser. Select and copy manually.' });
    }
  };

  const handleApplyReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setRefMsg(null);
    setApplyingRef(true);
    try {
      await applyReferralCode({
        referredUid: user.uid,
        referredIgn: profile?.ign || user.displayName || 'Player',
        code: refInput,
      });
      setRefInput('');
      try {
        sessionStorage.removeItem('legends_esports_pending_ref');
      } catch {
        // ignore storage errors
      }
      setRefMsg({
        type: 'ok',
        text: `Referral code applied! Your friend will receive ${REFERRAL_REWARD_COINS} coins once approved by Admin.`,
      });
    } catch (err) {
      setRefMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to apply referral code.',
      });
    } finally {
      setApplyingRef(false);
    }
  };

  const handleEquipBorder = (id: BorderTheme) => {
    setBorderTheme(id);
    try {
      localStorage.setItem(BORDER_STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
  };

  if (!user) {
    return (
      <section className="neon-card-strong rounded-3xl p-8 text-center max-w-xl mx-auto space-y-4">
        <Gamepad2 className="w-11 h-11 text-green-700 mx-auto" />
        <h2 className="font-display text-3xl font-extrabold text-slate-900">
          My Profile
        </h2>
        <p className="text-sm text-slate-500">
          Sign in with your Google account to view your Legend&apos;s eSports stats, wallet, and profile border.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="min-h-[46px] px-6 rounded-xl neon-btn text-sm cursor-pointer"
          >
            Sign In with Google
          </button>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[46px] px-5 rounded-xl neon-card hover:border-green-600 text-slate-900 font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Shield className="w-4 h-4 text-green-700" />
              Owner Admin Login
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!user.emailVerified) {
    return (
      <section className="neon-card rounded-2xl p-8 max-w-xl mx-auto space-y-4 text-center">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Verify Email Address
        </h2>
        <p className="text-sm text-slate-800">
          Please verify <strong className="text-amber-700">{user.email}</strong> before updating your player profile.
        </p>
        <button
          type="button"
          onClick={() => resendVerificationEmail()}
          className="min-h-[44px] px-5 rounded-xl neon-btn text-xs cursor-pointer"
        >
          Resend Verification Email
        </button>
      </section>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSaving(true);
    try {
      await savePlayerProfile({
        displayName,
        ign,
        freeFireUid,
        preferredGame,
        preferredMode,
        squadName,
        phone,
      });
      setStatusMsg({ type: 'ok', text: 'Profile updated successfully.' });
      setShowEditForm(false);
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const activeBorder =
    BORDER_OPTIONS.find((b) => b.id === borderTheme) || BORDER_OPTIONS[0];
  const displayIgn = profile?.ign || user.displayName || "Legend's Player";
  const displayUid = profile?.freeFireUid || user.uid.slice(0, 10);

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Screen 7: Winged Neon-Green Profile Hero */}
      <section className="neon-card-strong rounded-3xl p-6 text-center space-y-4 relative overflow-hidden">
        <h1 className="font-display text-2xl font-bold text-slate-900 tracking-wide">
          My Profile
        </h1>

        <div className="relative h-28 flex items-center justify-center">
          <NeonWings />
          <div
            className={`relative z-10 w-24 h-24 rounded-full overflow-hidden border-[3px] ${activeBorder.ring} ${activeBorder.glow} bg-black`}
          >
            <ResilientImage
              src={user.photoURL || ASSETS.appLogo}
              alt={displayIgn}
              className="w-full h-full object-cover"
              fallbackLabel="LE"
            />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 inline-flex items-center justify-center gap-1.5">
            <span>{displayIgn}</span>
            <BadgeCheck className="w-5 h-5 text-green-700" />
          </h2>
          <p className="font-mono text-xs text-slate-500">UID: {displayUid}</p>
          <div className="pt-1.5 inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
            <Crown className="w-3.5 h-3.5 text-amber-700" />
            <span>{isSuperAdmin ? 'Owner Super Admin' : 'Legend Player'}</span>
          </div>
        </div>

        {/* 3-Column Real Stats Bar matching Screen 7 */}
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-200">
          <div>
            <p className="text-[11px] text-slate-500">Wallet Coins</p>
            <p className="font-mono text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {walletBalance.toFixed(0)}
            </p>
          </div>
          <div className="border-x border-slate-200">
            <p className="text-[11px] text-slate-500">Total Matches</p>
            <p className="font-mono text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {publicProfile?.matchesPlayed ?? 0}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Total Kills</p>
            <p className="font-mono text-xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {publicProfile?.totalKills ?? 0}
            </p>
          </div>
        </div>
      </section>

      {/* Screen 7: Profile Border Selector */}
      <section className="neon-card rounded-2xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Profile Border</h3>
        <div className="grid grid-cols-4 gap-2.5">
          {BORDER_OPTIONS.map((opt) => {
            const selected = borderTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleEquipBorder(opt.id)}
                className={`p-2 rounded-xl border transition-colors flex flex-col items-center gap-1.5 cursor-pointer ${
                  selected
                    ? 'bg-green-50 border-green-500'
                    : 'bg-white border-slate-200 hover:border-green-200'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full border-2 ${opt.ring} ${opt.glow} overflow-hidden bg-black`}
                >
                  <ResilientImage
                    src={user.photoURL || ASSETS.appLogo}
                    alt={opt.label}
                    className="w-full h-full object-cover"
                    fallbackLabel="LE"
                  />
                </div>
                <span className="text-[10px] font-semibold text-slate-800 truncate w-full text-center">
                  {selected ? 'Equipped' : opt.label.split(' ')[1]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Referral Program Card: 1 Added Player = 10 Coins */}
      {(() => {
        const approvedCount = myReferrals.filter((r) => r.status === 'approved').length;
        const pendingCount = myReferrals.filter((r) => r.status === 'pending_verification').length;
        const earnedCoins = approvedCount * REFERRAL_REWARD_COINS;
        const inviteLink = myRefCode
          ? `${window.location.origin}/?ref=${encodeURIComponent(myRefCode)}`
          : '';
        return (
          <section className="neon-card-strong rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-green-50 border border-slate-200 flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5 text-green-700" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900 leading-tight">
                    Refer &amp; Earn
                  </h3>
                  <p className="text-xs text-slate-500">
                    Invite a player and earn{' '}
                    <span className="font-bold text-green-700">
                      <span role="img" aria-hidden="true" className="mr-0.5">💵</span>
                      {REFERRAL_REWARD_COINS} coins per player
                    </span>{' '}
                    after verification.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 self-start sm:self-center px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-mono text-xs font-bold whitespace-nowrap">
                <span role="img" aria-hidden="true">💵</span>
                +10 / Player
              </span>
            </div>

            {/* Your Referral Code & Invite Link */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Your Referral Code</p>
                  <p className="font-mono text-xl font-extrabold text-green-700 tracking-wider">
                    {loadingRefCode ? 'Generating...' : myRefCode || '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!myRefCode}
                    onClick={() => handleCopy('code', myRefCode)}
                    className="min-h-[38px] px-3 rounded-lg bg-white border border-green-200 hover:border-green-600 text-xs font-bold text-slate-900 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {copiedKey === 'code' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-700" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-green-700" />
                        Copy Code
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!inviteLink}
                    onClick={() => handleCopy('link', inviteLink)}
                    className="min-h-[38px] px-3 rounded-lg bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {copiedKey === 'link' ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" />
                        Invite Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Live Referral Stats */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                <p className="text-[10px] text-slate-500">Invited</p>
                <p className="font-mono text-base font-extrabold text-slate-900 tabular-nums">
                  {myReferrals.length}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                <p className="text-[10px] text-slate-500">Approved</p>
                <p className="font-mono text-base font-extrabold text-green-700 tabular-nums">
                  {approvedCount}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                <p className="text-[10px] text-slate-500">Pending</p>
                <p className="font-mono text-base font-extrabold text-amber-700 tabular-nums">
                  {pendingCount}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5">
                <p className="text-[10px] text-amber-700">Earned</p>
                <p className="font-mono text-base font-extrabold text-amber-700 tabular-nums">
                  {earnedCoins}
                </p>
              </div>
            </div>

            {/* Apply Friend's Referral Code */}
            <div className="border-t border-slate-200 pt-3.5 space-y-2.5">
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-green-700" />
                Have a Friend&apos;s Referral Code?
              </p>
              {appliedReferral ? (
                <div className="rounded-xl bg-white border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-slate-900 font-semibold truncate">
                      Applied <span className="font-mono text-green-700">{appliedReferral.referrerCode}</span> ({appliedReferral.referrerIgn})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Submitted {formatTimestamp(appliedReferral.createdAt)} · 10 coins reward for inviter
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                      appliedReferral.status === 'approved'
                        ? 'bg-green-100 text-green-700'
                        : appliedReferral.status === 'rejected'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {appliedReferral.status === 'pending_verification'
                      ? 'Pending'
                      : appliedReferral.status}
                  </span>
                </div>
              ) : (
                <form onSubmit={handleApplyReferral} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={refInput}
                    onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. LEG-ABC123)"
                    className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 font-mono text-sm uppercase text-slate-900 focus:outline-none focus:border-green-500"
                  />
                  <button
                    type="submit"
                    disabled={applyingRef || !refInput.trim()}
                    className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-bold text-xs cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {applyingRef ? 'Applying...' : 'Apply Code'}
                  </button>
                </form>
              )}

              {refMsg && (
                <p
                  className={`text-xs ${
                    refMsg.type === 'ok' ? 'text-green-700' : 'text-rose-700'
                  }`}
                >
                  {refMsg.text}
                </p>
              )}
            </div>

            {/* Recent Referrals List */}
            {myReferrals.length > 0 && (
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Your Invited Players
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {myReferrals.map((r) => (
                    <div
                      key={r.referralId}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{r.referredIgn}</p>
                        <p className="text-[10px] text-slate-500">{formatTimestamp(r.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-amber-700">+{r.rewardAmount}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            r.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : r.status === 'rejected'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {r.status === 'pending_verification' ? 'Pending' : r.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })()}

      {/* Screen 7: Interactive Menu List Rows */}
      <section className="neon-card rounded-2xl divide-y divide-slate-200 overflow-hidden">
        {isSuperAdmin && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 bg-green-50 hover:bg-green-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-bold text-green-700">
              <Shield className="w-5 h-5" />
              Open Super Admin Dashboard
            </span>
            <ChevronRight className="w-4 h-4 text-green-700" />
          </button>
        )}

        {onOpenWallet && (
          <button
            type="button"
            onClick={onOpenWallet}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-green-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Wallet className="w-5 h-5 text-green-700" />
              My Transactions &amp; Wallet
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        )}

        {onOpenMatches && (
          <button
            type="button"
            onClick={onOpenMatches}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-green-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Trophy className="w-5 h-5 text-green-700" />
              My Matches
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        )}

        {onOpenSchedule && (
          <button
            type="button"
            onClick={onOpenSchedule}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-green-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Calendar className="w-5 h-5 text-green-700" />
              Tournament Schedule
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        )}

        {onOpenApkDownload && (
          <button
            type="button"
            onClick={onOpenApkDownload}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <Youtube className="w-5 h-5 text-red-600" />
              YouTube Live Stream
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowEditForm((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-green-50 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
            <Settings className="w-5 h-5 text-green-700" />
            Edit Player Profile &amp; Game UIDs
          </span>
          <ChevronRight
            className={`w-4 h-4 text-slate-500 transition-transform ${
              showEditForm ? 'rotate-90' : ''
            }`}
          />
        </button>

        {onOpenLegalSection && (
          <button
            type="button"
            onClick={() => onOpenLegalSection('support')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-green-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <LifeBuoy className="w-5 h-5 text-green-700" />
              Support &amp; Rules
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        )}

        <button
          type="button"
          onClick={() => signOutUser()}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3 text-sm font-semibold text-rose-600">
            <LogOut className="w-5 h-5" />
            Sign Out
          </span>
          <ChevronRight className="w-4 h-4 text-rose-600" />
        </button>
      </section>

      {statusMsg && !showEditForm && (
        <div
          className={`p-3 rounded-xl border text-xs ${
            statusMsg.type === 'ok'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Expandable Edit Profile Form */}
      {showEditForm && (
        <form onSubmit={handleSubmit} className="neon-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-xl font-bold text-slate-900">
            Update Game Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Full Name *</label>
              <input
                type="text"
                required
                maxLength={VALIDATION_LIMITS.displayNameMax}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Game Name (IGN) *</label>
              <input
                type="text"
                required
                minLength={VALIDATION_LIMITS.ignMin}
                maxLength={VALIDATION_LIMITS.ignMax}
                value={ign}
                onChange={(e) => setIgn(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Free Fire MAX UID</label>
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.gameUidMax}
                value={freeFireUid}
                onChange={(e) => setFreeFireUid(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Game</label>
              <select
                value={preferredGame}
                onChange={(e) => setPreferredGame(e.target.value as GameTitle)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
              >
                <option value="Free Fire MAX">Free Fire MAX</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Preferred Mode</label>
              <select
                value={preferredMode}
                onChange={(e) => setPreferredMode(e.target.value as MatchMode)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
              >
                <option value="Solo">Solo</option>
                <option value="Duo">Duo</option>
                <option value="Squad">Squad</option>
                <option value="CS Headshot">CS Headshot</option>
              </select>
            </div>
          </div>

          {statusMsg && (
            <p
              className={`text-xs ${
                statusMsg.type === 'ok' ? 'text-green-700' : 'text-rose-700'
              }`}
            >
              {statusMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] rounded-xl neon-btn text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}
    </div>
  );
}

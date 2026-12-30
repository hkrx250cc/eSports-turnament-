import React, { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  ImagePlus,
  KeyRound,
  Lock,
  MapPin,
  ShieldCheck,
  Trophy,
  Unlock,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchRoomCredentials,
  fetchTournamentJoinedPlayers,
  fetchTournamentResults,
  fetchUserVerificationForTournament,
  joinTournament,
  saveRewardConfig,
  submitWinnerVerification,
} from '../services/esportsService';
import {
  AppRewardConfig,
  MatchResult,
  Registration,
  RoomCredentials,
  Tournament,
  VALIDATION_LIMITS,
  WinnerVerification,
  formatScheduleDate,
  getTournamentArtwork,
  isPaidTournament,
} from '../types/esports';
import {
  CompressedScreenshot,
  compressResultScreenshot,
} from '../utils/screenshotHelper';
import { ResilientImage } from './ResilientImage';

interface TournamentDetailModalProps {
  tournament: Tournament | null;
  registration: Registration | undefined;
  rewardConfig: AppRewardConfig;
  onClose: () => void;
  onRegistered: () => void;
  onGoProfile: () => void;
}

export function TournamentDetailModal({
  tournament,
  registration,
  rewardConfig,
  onClose,
  onRegistered,
}: TournamentDetailModalProps) {
  const { user, profile, isSuperAdmin, setAuthModalOpen } = useAuth();

  const [playerIgn, setPlayerIgn] = useState('');
  const [gameUid, setGameUid] = useState('');
  const [joining, setJoining] = useState(false);
  const [unlockingPaid, setUnlockingPaid] = useState(false);
  const [error, setError] = useState('');

  const [roomCreds, setRoomCreds] = useState<RoomCredentials | null>(null);
  const [roomLoading, setRoomLoading] = useState(false);
  const [copiedField, setCopiedField] = useState<'id' | 'pass' | null>(null);
  const [results, setResults] = useState<MatchResult[]>([]);

  // Joined Players (Name & UID roster)
  const [joinedPlayers, setJoinedPlayers] = useState<Registration[]>([]);
  const [loadingPlayers, setLoadingPlayers] = useState(false);

  // Match Result Screenshot Submission
  const [existingSubmission, setExistingSubmission] = useState<WinnerVerification | null>(null);
  const [selectedScreenshot, setSelectedScreenshot] = useState<CompressedScreenshot | null>(null);
  const [processingShot, setProcessingShot] = useState(false);
  const [proofReference, setProofReference] = useState('');
  const [claimPlacement, setClaimPlacement] = useState('1');
  const [claimKills, setClaimKills] = useState('0');
  const [submittingProof, setSubmittingProof] = useState(false);
  const [proofMessage, setProofMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [zoomShotUrl, setZoomShotUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!tournament) return;
    setError('');
    setProofMessage(null);
    setProofReference('');
    setSelectedScreenshot(null);
    setExistingSubmission(null);
    setRoomCreds(null);
    setResults([]);
    setJoinedPlayers([]);
    setZoomShotUrl(null);

    if (profile) {
      setPlayerIgn(profile.ign || '');
      setGameUid(profile.freeFireUid || '');
    }

    if (registration?.status === 'approved' || isSuperAdmin) {
      setRoomLoading(true);
      fetchRoomCredentials(tournament.tournamentId)
        .then(setRoomCreds)
        .catch(() => setRoomCreds(null))
        .finally(() => setRoomLoading(false));
    }

    if (user && (user.emailVerified || isSuperAdmin)) {
      setLoadingPlayers(true);
      fetchTournamentJoinedPlayers(tournament.tournamentId)
        .then(setJoinedPlayers)
        .catch(() => setJoinedPlayers([]))
        .finally(() => setLoadingPlayers(false));

      fetchUserVerificationForTournament(tournament.tournamentId, user.uid)
        .then(setExistingSubmission)
        .catch(() => setExistingSubmission(null));
    }

    if (tournament.status === 'completed') {
      fetchTournamentResults(tournament.tournamentId)
        .then((resList) => {
          setResults(resList);
          if (user) {
            const mine = resList.find((r) => r.userId === user.uid);
            if (mine) {
              setClaimPlacement(String(mine.placement));
              setClaimKills(String(mine.kills));
            }
          }
        })
        .catch(() => setResults([]));
    }
  }, [tournament, profile, registration, isSuperAdmin, user]);

  if (!tournament) return null;

  const slotsLeft = Math.max(0, tournament.maxSlots - tournament.joinedCount);
  const canJoin = tournament.status === 'upcoming' && slotsLeft > 0 && !registration;
  const paid = isPaidTournament(tournament);
  const entryFee = paid ? tournament.entryFee ?? rewardConfig.paidEntryProposal : 0;
  const perKillReward = tournament.perKillReward ?? 0;
  const winnerPrize = tournament.winnerPrize ?? rewardConfig.freeWinnerRewardProposal;
  const paidEntryLocked = paid && rewardConfig.paidSectionLocked;

  const handleCopy = async (val: string, field: 'id' | 'pass') => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleUnlockPaidMatches = async () => {
    if (!user || !isSuperAdmin) return;
    setError('');
    setUnlockingPaid(true);
    try {
      await saveRewardConfig({
        freeWinnerRewardProposal: rewardConfig.freeWinnerRewardProposal,
        paidEntryProposal: rewardConfig.paidEntryProposal,
        paidPerKillProposal: rewardConfig.paidPerKillProposal,
        paidWinnerBonusProposal: rewardConfig.paidWinnerBonusProposal,
        paidSectionLocked: false,
        realMoneyEnabled: Boolean(rewardConfig.realMoneyEnabled ?? false),
        legalLockReason: rewardConfig.legalLockReason,
        adMobEnabled: rewardConfig.adMobEnabled,
        adMobBannerUnitId: rewardConfig.adMobBannerUnitId || '',
        adMobInterstitialUnitId: rewardConfig.adMobInterstitialUnitId || '',
        merchantUpiId: rewardConfig.merchantUpiId || '',
        apkDownloadUrl: rewardConfig.apkDownloadUrl || '',
        apkVersion: rewardConfig.apkVersion || '',
        youtubeLiveUrl: rewardConfig.youtubeLiveUrl || '',
        youtubeLiveLabel: rewardConfig.youtubeLiveLabel || '',
        adminUid: user.uid,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unlock paid matches.');
    } finally {
      setUnlockingPaid(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    setError('');
    setJoining(true);
    try {
      await joinTournament({
        tournament,
        userId: user.uid,
        playerIgn,
        gameUid,
      });
      onRegistered();
      fetchTournamentJoinedPlayers(tournament.tournamentId)
        .then(setJoinedPlayers)
        .catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register for tournament.');
    } finally {
      setJoining(false);
    }
  };

  const handleScreenshotFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProofMessage(null);
    setProcessingShot(true);
    try {
      const compressed = await compressResultScreenshot(file);
      setSelectedScreenshot(compressed);
    } catch (err) {
      setSelectedScreenshot(null);
      setProofMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Invalid screenshot image.',
      });
    } finally {
      setProcessingShot(false);
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !registration) return;
    if (!selectedScreenshot) {
      setProofMessage({
        type: 'err',
        text: 'Please upload a JPG, JPEG, or PNG Free Fire MAX result screenshot first.',
      });
      return;
    }
    setProofMessage(null);
    setSubmittingProof(true);
    try {
      const fallbackRef = `Screenshot: ${selectedScreenshot.fileName}`.slice(
        0,
        VALIDATION_LIMITS.proofRefMax
      );
      const cleanRef =
        proofReference.trim().length >= VALIDATION_LIMITS.proofRefMin
          ? proofReference.trim().slice(0, VALIDATION_LIMITS.proofRefMax)
          : fallbackRef;

      await submitWinnerVerification({
        tournament,
        userId: user.uid,
        playerIgn: registration.playerIgn || profile?.ign || 'Player',
        placement: Number(claimPlacement) || 1,
        kills: Number(claimKills) || 0,
        proofReference: cleanRef,
        proposedRewardAmount: winnerPrize,
        screenshotDataUrl: selectedScreenshot.dataUrl,
        screenshotMime: selectedScreenshot.mime,
        screenshotFileName: selectedScreenshot.fileName,
      });
      const saved = await fetchUserVerificationForTournament(
        tournament.tournamentId,
        user.uid
      );
      setExistingSubmission(saved);
      setSelectedScreenshot(null);
      setProofReference('');
      setProofMessage({
        type: 'ok',
        text: 'Result screenshot submitted! Status is Pending until Admin verifies kills, placement, and winner.',
      });
    } catch (err) {
      setProofMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit result screenshot.',
      });
    } finally {
      setSubmittingProof(false);
    }
  };

  const ruleLines = tournament.rules
    .split('\n')
    .map((line) => line.replace(/^[•*-]\s*/, '').trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tournament-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90svh] overflow-y-auto overscroll-contain bg-white border-2 border-green-200 rounded-t-3xl sm:rounded-3xl shadow-lg shadow-green-500/12">
        {/* Hero Match Banner matching Screen 4 */}
        <div className="relative h-52 sm:h-60 overflow-hidden">
          <ResilientImage
            src={getTournamentArtwork(tournament)}
            alt={tournament.title}
            className="w-full h-full object-cover object-top"
            fallbackLabel={tournament.map}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-50 via-white/55 to-black/30" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tournament details"
            className="absolute top-4 right-4 min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl bg-black/55 border border-green-300 text-white hover:bg-green-600 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-5 right-5 text-center sm:text-left">
            <p className="text-xs font-bold tracking-wider text-green-700 uppercase">
              {tournament.game} · {tournament.mode}
            </p>
            <h2
              id="tournament-modal-title"
              className="font-display text-3xl sm:text-4xl font-extrabold text-white drop-shadow leading-tight"
            >
              {tournament.title}
            </h2>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Spec Table matching Screen 4 */}
          <div className="neon-card rounded-2xl p-4 divide-y divide-slate-200 text-sm">
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <span role="img" aria-hidden="true" className="text-base leading-none select-none">💵</span>
                Entry Fee
              </span>
              {paid ? (
                <span className="font-mono font-bold text-amber-700">
                  💵 {entryFee} Coins (Paid)
                </span>
              ) : (
                <span className="font-mono font-bold text-green-700">Free Entry</span>
              )}
            </div>
            {perKillReward > 0 && (
              <div className="py-2 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-slate-500">
                  <span role="img" aria-hidden="true" className="text-base leading-none select-none">🎯</span>
                  Per Kill Reward
                </span>
                <span className="font-mono font-bold text-amber-700">
                  💵 {perKillReward} Coins / Kill
                </span>
              </div>
            )}
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Trophy className="w-4 h-4 text-amber-700" />
                Winner Prize
              </span>
              <span className="font-mono font-bold text-amber-700">
                💵 {winnerPrize} Coins
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Award className="w-4 h-4 text-green-700" />
                Reward / Perk
              </span>
              <span className="font-semibold text-slate-900 text-right truncate max-w-[200px]">
                {tournament.rewardSummary}
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <MapPin className="w-4 h-4 text-green-700" />
                Map
              </span>
              <span className="font-semibold text-slate-900">{tournament.map}</span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Users className="w-4 h-4 text-green-700" />
                Slots
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {tournament.joinedCount}/{tournament.maxSlots} ({slotsLeft} left)
              </span>
            </div>
            <div className="py-2 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Calendar className="w-4 h-4 text-green-700" />
                Time
              </span>
              <span className="font-semibold text-slate-900">
                {formatScheduleDate(tournament.scheduledAt)}
              </span>
            </div>
          </div>

          {/* Room Info (After Join) matching Screen 4 */}
          <div className="neon-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {registration?.status === 'approved' || isSuperAdmin ? (
                  <KeyRound className="w-4 h-4 text-green-700" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-700" />
                )}
                <h3 className="text-sm font-bold text-slate-900">Room Info (After Join)</h3>
              </div>
              {registration && (
                <span
                  className={`text-xs font-bold ${
                    registration.status === 'approved'
                      ? 'text-green-700'
                      : registration.status === 'rejected'
                      ? 'text-rose-600'
                      : 'text-amber-700'
                  }`}
                >
                  {registration.status === 'approved'
                    ? `Approved · Slot #${registration.slotNumber}`
                    : registration.status === 'rejected'
                    ? 'Rejected'
                    : 'Pending Approval'}
                </span>
              )}
            </div>

            {registration?.status === 'approved' || isSuperAdmin ? (
              roomLoading ? (
                <p className="text-xs text-slate-500">Loading room credentials...</p>
              ) : roomCreds && (roomCreds.isReleased || isSuperAdmin) ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                    <div>
                      <p className="text-[11px] text-slate-500">Room ID</p>
                      <p className="font-mono text-base font-bold text-green-700 tabular-nums">
                        {roomCreds.roomId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(roomCreds.roomId, 'id')}
                      className="min-h-[38px] px-3.5 rounded-xl neon-btn text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'id' ? <Check className="w-4 h-4" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedField === 'id' ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200">
                    <div>
                      <p className="text-[11px] text-slate-500">Password</p>
                      <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {roomCreds.roomPassword}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(roomCreds.roomPassword, 'pass')}
                      className="min-h-[38px] px-3.5 rounded-xl neon-btn text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'pass' ? <Check className="w-4 h-4" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedField === 'pass' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Room ID &amp; Password will appear here once released by the Admin.
                </p>
              )
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                  <div>
                    <p>Room ID : ******</p>
                    <p className="mt-1">Password : ******</p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-amber-700 font-sans font-semibold">
                    {registration?.status === 'pending'
                      ? 'Pending Approval'
                      : registration?.status === 'rejected'
                      ? 'Rejected'
                      : 'Locked'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {registration?.status === 'pending'
                    ? 'Aapka slot join ho chuka hai — Admin approval ke baad Room ID & Password yahin dikhega.'
                    : 'Sirf joined & approved players ko Room ID aur Password dikhta hai.'}
                </p>
              </div>
            )}
          </div>

          {/* Joined Players List — Name & Free Fire UID */}
          <div className="neon-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-green-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Joined Players (Name &amp; UID)
                </h3>
              </div>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-green-100 text-green-800 border border-green-200">
                {user ? joinedPlayers.length : tournament.joinedCount} / {tournament.maxSlots}
              </span>
            </div>

            {!user ? (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-600">
                  Joined players ka Name aur UID dekhne ke liye sign in karein.
                </span>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="shrink-0 min-h-[34px] px-3 rounded-lg bg-green-600 hover:bg-green-700 text-white font-bold text-[11px] cursor-pointer transition-colors"
                >
                  Sign In
                </button>
              </div>
            ) : loadingPlayers ? (
              <p className="text-xs text-slate-500 py-2">Loading joined players...</p>
            ) : joinedPlayers.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Abhi tak kisi player ne join nahi kiya hai. Pehle banen!
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-200 bg-white">
                {joinedPlayers.map((p, idx) => (
                  <div
                    key={p.registrationId}
                    className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-md bg-green-50 border border-green-200 text-green-800 font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                        {p.slotNumber > 0 ? p.slotNumber : idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{p.playerIgn}</p>
                        <p className="font-mono text-[11px] text-slate-600 truncate">
                          UID: {p.gameUid}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        p.status === 'approved'
                          ? 'bg-green-100 text-green-800 border-green-200'
                          : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}
                    >
                      {p.status === 'approved' ? 'Approved' : 'Joined'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Join Form — ONLY Game Name (IGN) & Game UID */}
          {canJoin && (
            paidEntryLocked ? (
              <div className="rounded-2xl p-4 sm:p-5 bg-amber-50 border-2 border-amber-300 space-y-3">
                <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Paid Match Joining Locked</span>
                </div>
                <p className="text-xs text-amber-900 leading-relaxed">
                  {rewardConfig.legalLockReason}
                </p>
                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {error}
                  </div>
                )}
                {isSuperAdmin ? (
                  <button
                    type="button"
                    disabled={unlockingPaid}
                    onClick={handleUnlockPaidMatches}
                    className="w-full min-h-[44px] px-4 rounded-xl bg-green-500 hover:bg-green-600 text-white font-extrabold text-xs uppercase tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <Unlock className="w-4 h-4" />
                    {unlockingPaid ? 'Turning ON Paid Matches...' : 'Paid Match Chalu Karein (Unlock Now)'}
                  </button>
                ) : (
                  <p className="text-[11px] text-amber-800">
                    No coins are deducted automatically. The Admin can unlock paid bracket joining
                    inside Super Admin → Rewards &amp; Compliance.
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleJoin} className="neon-card-strong rounded-2xl p-4 sm:p-5 space-y-4">
                {!user ? (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="w-full min-h-[48px] rounded-xl neon-btn text-sm uppercase tracking-wide cursor-pointer"
                  >
                    Sign In with Google to Join
                  </button>
                ) : (
                  <>
                    <p className="text-xs text-slate-800">
                      {paid
                        ? `Enter your Game Name and Game UID. Your slot stays pending until the Admin verifies your 💵 ${entryFee} Coins entry — no coins are deducted automatically.`
                        : 'Enter only your Game Name and Game UID to join this free match.'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Game Name (IGN) *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={VALIDATION_LIMITS.ignMin}
                          maxLength={VALIDATION_LIMITS.ignMax}
                          value={playerIgn}
                          onChange={(e) => setPlayerIgn(e.target.value)}
                          placeholder="Enter in-game name"
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-green-200 text-sm text-slate-900 placeholder:text-[#64748B] focus:outline-none focus:border-green-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-500 mb-1">
                          Free Fire MAX UID *
                        </label>
                        <input
                          type="text"
                          required
                          minLength={VALIDATION_LIMITS.gameUidMin}
                          maxLength={VALIDATION_LIMITS.gameUidMax}
                          value={gameUid}
                          onChange={(e) => setGameUid(e.target.value)}
                          placeholder="Numeric Game UID"
                          className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-green-200 text-sm font-mono text-slate-900 placeholder:text-[#64748B] focus:outline-none focus:border-green-500"
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={joining}
                      className={`w-full min-h-[48px] rounded-xl text-sm uppercase tracking-wide cursor-pointer disabled:opacity-50 font-extrabold text-white transition-colors ${
                        paid ? 'bg-amber-600 hover:bg-amber-700' : 'neon-btn'
                      }`}
                    >
                      {joining
                        ? 'Joining Match...'
                        : paid
                        ? `Join Paid Match (💵 ${entryFee} Coins)`
                        : 'Join Free Match'}
                    </button>
                  </>
                )}
              </form>
            )
          )}

          {/* Tournament Rules Checklist matching Screen 4 */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Tournament Rules</h3>
            <ul className="space-y-1.5">
              {ruleLines.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Completed Match Results */}
          {tournament.status === 'completed' && results.length > 0 && (
            <div className="space-y-3 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-700" />
                <h3 className="text-sm font-bold text-slate-900">Official Match Results</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3">Rank</th>
                      <th className="py-2 px-3">Player</th>
                      <th className="py-2 px-3 text-right">Kills</th>
                      <th className="py-2 px-3 text-right">Points</th>
                      <th className="py-2 pl-3 text-right">Award</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {results.map((r) => (
                      <tr key={r.resultId}>
                        <td className="py-2.5 pr-3 font-mono font-bold text-amber-700 tabular-nums">
                          #{r.placement}
                        </td>
                        <td className="py-2.5 px-3 text-slate-900">{r.playerIgn}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                          {r.kills}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-green-700">
                          {r.totalPoints}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-amber-700">
                          <span className="inline-flex items-center justify-end gap-1">
                            {r.verifiedWinner && <BadgeCheck className="w-3.5 h-3.5 text-green-700" />}
                            <span>{r.sponsorAward || 'Leaderboard Pts'}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Match Result Screenshot Submission (Directly Inside Tournament Match) */}
          {user && registration && registration.status !== 'rejected' && (
            <div className="neon-card rounded-2xl p-4 space-y-3 border border-green-200">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-green-700" />
                  Match Result Screenshot
                </h3>
                {existingSubmission && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${
                      existingSubmission.status === 'verified'
                        ? 'bg-green-100 text-green-800 border-green-200'
                        : existingSubmission.status === 'rejected'
                        ? 'bg-rose-100 text-rose-700 border-rose-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }`}
                  >
                    {existingSubmission.status === 'verified' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        Approved
                      </>
                    ) : existingSubmission.status === 'rejected' ? (
                      <>
                        <XCircle className="w-3 h-3" />
                        Rejected
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3" />
                        Pending
                      </>
                    )}
                  </span>
                )}
              </div>

              {existingSubmission ? (
                <div className="space-y-2.5">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    {existingSubmission.screenshotDataUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setZoomShotUrl(existingSubmission.screenshotDataUrl as string)
                        }
                        className="w-24 h-16 rounded-lg overflow-hidden border border-slate-300 bg-slate-900 shrink-0 relative cursor-pointer"
                      >
                        <img
                          src={existingSubmission.screenshotDataUrl}
                          alt="Submitted result screenshot"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 text-white text-[9px] font-bold inline-flex items-center gap-0.5">
                          <Eye className="w-2.5 h-2.5" />
                        </span>
                      </button>
                    ) : (
                      <div className="w-24 h-16 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400 shrink-0">
                        <Camera className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1 text-xs">
                      <p className="font-bold text-slate-900">
                        Screenshot submitted (duplicate blocked)
                      </p>
                      <p className="text-slate-600">
                        Claimed: Rank #{existingSubmission.placement} · {existingSubmission.kills}{' '}
                        Kills (unverified)
                      </p>
                      {existingSubmission.status === 'verified' && (
                        <p className="font-bold text-green-700">
                          Verified: Rank #
                          {existingSubmission.verifiedPlacement ?? existingSubmission.placement} ·{' '}
                          {existingSubmission.verifiedKills ?? existingSubmission.kills} Kills
                          {existingSubmission.isWinner ? ' · Winner' : ''}
                        </p>
                      )}
                      {existingSubmission.adminNote && (
                        <p className="text-slate-700">Note: {existingSubmission.adminNote}</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitProof} className="space-y-3">
                  <p className="text-[11px] text-slate-600">
                    Free Fire MAX Custom Room result screenshot upload karein (JPG, JPEG, PNG).
                    Admin verify karne ke baad hi kills, rank aur winner leaderboard me update
                    honge.
                  </p>

                  {selectedScreenshot ? (
                    <div className="space-y-2">
                      <div className="rounded-xl overflow-hidden border-2 border-green-300 bg-slate-900">
                        <img
                          src={selectedScreenshot.dataUrl}
                          alt="Screenshot preview"
                          className="w-full max-h-52 object-contain mx-auto"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                        <span className="truncate font-medium">
                          {selectedScreenshot.fileName} ({selectedScreenshot.approxKb} KB)
                        </span>
                        <label className="shrink-0 px-3 py-1 rounded-lg bg-green-50 border border-green-200 text-green-700 font-bold cursor-pointer">
                          Change
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                            onChange={handleScreenshotFile}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-green-300 bg-green-50/40 hover:bg-green-50 cursor-pointer transition-colors text-center">
                      <ImagePlus className="w-6 h-6 text-green-600" />
                      <span className="text-xs font-bold text-slate-900">
                        {processingShot
                          ? 'Preparing preview...'
                          : 'Upload Result Screenshot (JPG / PNG / JPEG)'}
                      </span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                        onChange={handleScreenshotFile}
                        disabled={processingShot}
                        className="sr-only"
                      />
                    </label>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Rank Claim</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={claimPlacement}
                        onChange={(e) => setClaimPlacement(e.target.value)}
                        className="w-full min-h-[38px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 font-mono text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Kills Claim</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={claimKills}
                        onChange={(e) => setClaimKills(e.target.value)}
                        className="w-full min-h-[38px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 font-mono text-sm text-slate-900"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-[11px] text-slate-500 mb-1">
                        Optional Note / Room ID
                      </label>
                      <input
                        type="text"
                        maxLength={VALIDATION_LIMITS.proofRefMax}
                        value={proofReference}
                        onChange={(e) => setProofReference(e.target.value)}
                        placeholder="e.g. Match scoreboard"
                        className="w-full min-h-[38px] px-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-900"
                      />
                    </div>
                  </div>

                  {proofMessage && (
                    <p
                      className={`text-xs font-semibold ${
                        proofMessage.type === 'ok' ? 'text-green-700' : 'text-rose-700'
                      }`}
                    >
                      {proofMessage.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={!selectedScreenshot || processingShot || submittingProof}
                    className="w-full min-h-[44px] px-4 rounded-xl neon-btn text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    {submittingProof ? 'Submitting Screenshot...' : 'Submit Result Screenshot'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {zoomShotUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomShotUrl(null)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
              <p className="text-xs font-bold text-slate-900">Result Screenshot Preview</p>
              <button
                type="button"
                onClick={() => setZoomShotUrl(null)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 p-2">
              <img
                src={zoomShotUrl}
                alt="Zoomed result screenshot"
                className="w-full max-h-[75svh] object-contain mx-auto"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

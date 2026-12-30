import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Crosshair,
  Eye,
  History,
  ImagePlus,
  KeyRound,
  ShieldCheck,
  Trophy,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchPlayerMatchHistory,
  submitWinnerVerification,
  subscribeUserWinnerVerifications,
} from '../services/esportsService';
import {
  MatchResult,
  Registration,
  Sponsorship,
  Tournament,
  VALIDATION_LIMITS,
  WinnerVerification,
  formatScheduleDate,
  isPaidTournament,
} from '../types/esports';
import {
  CompressedScreenshot,
  compressResultScreenshot,
} from '../utils/screenshotHelper';
import { SponsorBanner } from './SponsorBanner';

interface ScheduleViewProps {
  tournaments: Tournament[];
  sponsors: Sponsorship[];
  registrations: Record<string, Registration>;
  onSelectTournament: (t: Tournament) => void;
}

export function ScheduleView({
  tournaments,
  sponsors,
  registrations,
  onSelectTournament,
}: ScheduleViewProps) {
  const [entryFilter, setEntryFilter] = useState<'all' | 'free' | 'paid'>('all');
  const scheduled = tournaments.filter((t) => {
    if (t.status !== 'upcoming' && t.status !== 'live') return false;
    const paid = isPaidTournament(t);
    if (entryFilter === 'free' && paid) return false;
    if (entryFilter === 'paid' && !paid) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-slate-900">Match Schedule</h2>
          <p className="text-sm text-slate-500 mt-1">
            Chronological schedule for upcoming and live Free &amp; Paid Free Fire MAX brackets.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setEntryFilter('all')}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              entryFilter === 'all'
                ? 'bg-green-500 border-green-500 text-slate-900'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setEntryFilter('free')}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              entryFilter === 'free'
                ? 'bg-green-500 border-green-500 text-white'
                : 'bg-white border-slate-200 text-green-700'
            }`}
          >
            Free
          </button>
          <button
            type="button"
            onClick={() => setEntryFilter('paid')}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              entryFilter === 'paid'
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white border-amber-200 text-amber-800'
            }`}
          >
            💵 Paid
          </button>
        </div>
      </div>

      <SponsorBanner
        sponsors={sponsors}
        placement="schedule_spotlight"
        title="Schedule Partner Spotlight"
      />

      {scheduled.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <Calendar className="w-9 h-9 text-green-700 mx-auto" />
          <p className="text-sm font-medium text-slate-900">
            No upcoming {entryFilter === 'all' ? '' : `${entryFilter} `}matches scheduled
          </p>
          <p className="text-xs text-slate-500">
            New Free Fire MAX tournaments will appear here once published.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {scheduled.map((t) => {
            const reg = registrations[t.tournamentId];
            const paid = isPaidTournament(t);
            const entryFee = paid ? t.entryFee ?? 10 : 0;
            return (
              <div
                key={t.tournamentId}
                className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                        paid
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-green-100 text-green-700 border border-green-200'
                      }`}
                    >
                      {paid ? 'Paid' : 'Free'}
                    </span>
                    <span className="font-mono font-semibold text-green-700 tabular-nums">
                      {formatScheduleDate(t.scheduledAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-800 font-medium">{t.game}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.mode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.map}</span>
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 truncate">
                    {t.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    {paid ? (
                      <span className="text-amber-700 font-semibold">
                        💵 Paid Entry: {entryFee} Coins
                      </span>
                    ) : (
                      <span className="text-green-700 font-semibold">Free Entry</span>
                    )}
                    <span>
                      Reward: <strong className="text-slate-800">{t.rewardSummary}</strong>
                    </span>
                    {t.sponsorName && (
                      <span>
                        Sponsor: <strong className="text-slate-900">{t.sponsorName}</strong>
                      </span>
                    )}
                    <span>
                      Slots:{' '}
                      <strong className="font-mono text-slate-900 tabular-nums">
                        {t.joinedCount}/{t.maxSlots}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {t.status === 'live' && (
                    <span className="text-xs font-semibold text-green-700">Ongoing</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectTournament(t)}
                    className={`min-h-[44px] px-4 rounded-xl text-white font-extrabold text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      paid
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600'
                    }`}
                  >
                    {reg?.status === 'approved'
                      ? 'Room Credentials'
                      : reg
                      ? 'View Status'
                      : paid
                      ? 'Register Paid'
                      : 'Register Free'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface MyMatchesViewProps {
  tournaments: Tournament[];
  registrations: Record<string, Registration>;
  onSelectTournament: (t: Tournament) => void;
  onGoArenas: () => void;
}

export function MyMatchesView({
  tournaments,
  registrations,
  onSelectTournament,
  onGoArenas,
}: MyMatchesViewProps) {
  const { user, profile, publicProfile, setAuthModalOpen } = useAuth();
  const [matchHistory, setMatchHistory] = useState<Record<string, MatchResult>>({});
  const [verifications, setVerifications] = useState<WinnerVerification[]>([]);

  // Screenshot submission modal state
  const [uploadTarget, setUploadTarget] = useState<Tournament | null>(null);
  const [selectedScreenshot, setSelectedScreenshot] = useState<CompressedScreenshot | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [claimPlacement, setClaimPlacement] = useState('1');
  const [claimKills, setClaimKills] = useState('0');
  const [proofNote, setProofNote] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);

  // Full image preview lightbox state
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  useEffect(() => {
    if (!user || !user.emailVerified || tournaments.length === 0) {
      setMatchHistory({});
      return;
    }
    const completedIds = tournaments
      .filter((t) => t.status === 'completed')
      .map((t) => t.tournamentId);
    if (completedIds.length === 0) {
      setMatchHistory({});
      return;
    }
    fetchPlayerMatchHistory(user.uid, completedIds)
      .then(setMatchHistory)
      .catch(() => setMatchHistory({}));
  }, [user, tournaments]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setVerifications([]);
      return;
    }
    const unsub = subscribeUserWinnerVerifications(user.uid, setVerifications);
    return () => unsub();
  }, [user]);

  const openUploadModal = (tournament: Tournament) => {
    setUploadTarget(tournament);
    setSelectedScreenshot(null);
    setProcessingImage(false);
    setClaimPlacement('1');
    setClaimKills('0');
    setProofNote('');
    setUploadError(null);
    setUploadSuccess(null);
  };

  const closeUploadModal = () => {
    if (submittingProof) return;
    setUploadTarget(null);
    setSelectedScreenshot(null);
    setUploadError(null);
    setUploadSuccess(null);
  };

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setProcessingImage(true);
    try {
      const compressed = await compressResultScreenshot(file);
      setSelectedScreenshot(compressed);
    } catch (err) {
      setSelectedScreenshot(null);
      setUploadError(err instanceof Error ? err.message : 'Unable to process selected image.');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleSubmitScreenshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !uploadTarget) return;
    const reg = registrations[uploadTarget.tournamentId];
    if (!reg) {
      setUploadError('You can only submit a result screenshot for registered matches.');
      return;
    }
    if (!selectedScreenshot) {
      setUploadError('Please select a JPG, JPEG, or PNG Free Fire MAX result screenshot first.');
      return;
    }

    setUploadError(null);
    setSubmittingProof(true);
    try {
      const fallbackRef = `Screenshot: ${selectedScreenshot.fileName}`.slice(
        0,
        VALIDATION_LIMITS.proofRefMax
      );
      const proofRef =
        proofNote.trim().length >= VALIDATION_LIMITS.proofRefMin
          ? proofNote.trim().slice(0, VALIDATION_LIMITS.proofRefMax)
          : fallbackRef;

      await submitWinnerVerification({
        tournament: uploadTarget,
        userId: user.uid,
        playerIgn: reg.playerIgn || profile?.ign || 'Player',
        placement: Number(claimPlacement) || 1,
        kills: Number(claimKills) || 0,
        proofReference: proofRef,
        proposedRewardAmount: uploadTarget.winnerPrize ?? 0,
        screenshotDataUrl: selectedScreenshot.dataUrl,
        screenshotMime: selectedScreenshot.mime,
        screenshotFileName: selectedScreenshot.fileName,
      });
      setUploadSuccess(
        'Screenshot submitted! Status is now Pending until Admin verifies your kills, placement, and winner.'
      );
      setSelectedScreenshot(null);
      setTimeout(() => {
        setUploadTarget(null);
        setUploadSuccess(null);
      }, 1300);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Failed to submit result screenshot.'
      );
    } finally {
      setSubmittingProof(false);
    }
  };

  if (!user) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-xl mx-auto space-y-4">
        <KeyRound className="w-10 h-10 text-green-700 mx-auto" />
        <h2 className="font-display text-2xl font-bold text-slate-900">
          My Matches, Kill Tracking &amp; Room Pass
        </h2>
        <p className="text-sm text-slate-500">
          Sign in to track your tournament approvals, slot numbers, kill history, and winner verification status.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm transition-colors cursor-pointer"
        >
          Sign In
        </button>
      </section>
    );
  }

  const joinedTournaments = tournaments.filter((t) => Boolean(registrations[t.tournamentId]));
  const verificationByTournament: Record<string, WinnerVerification> = {};
  for (const v of verifications) {
    verificationByTournament[v.tournamentId] = v;
  }
  const historyRows = Object.values(matchHistory).sort((a, b) =>
    b.tournamentId.localeCompare(a.tournamentId)
  );
  const totalKills = publicProfile?.totalKills ?? 0;
  const matchesPlayed = publicProfile?.matchesPlayed ?? 0;
  const avgKills = matchesPlayed > 0 ? (totalKills / matchesPlayed).toFixed(1) : '0.0';

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="font-display text-3xl font-bold text-slate-900">
          My Matches, History &amp; Kill Tracking
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Approved entries unlock private lobby Room ID and Password credentials. Completed matches record your official kills and winner verification.
        </p>
      </div>

      {/* Career Kill Tracking Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Matches Played</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {matchesPlayed}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Verified Wins</p>
          <p className="font-mono text-2xl font-bold text-green-700 tabular-nums mt-1">
            {publicProfile?.wins ?? 0}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Tracked Kills</p>
          <p className="font-mono text-2xl font-bold text-green-700 tabular-nums mt-1">
            {totalKills}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Kills / Match</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {avgKills}
          </p>
        </div>
      </section>

      {/* Active & Registered Matches */}
      <section className="space-y-4">
        <h3 className="font-display text-2xl font-bold text-slate-900">Registered Tournaments</h3>
        {joinedTournaments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4">
            <p className="text-sm font-medium text-slate-900">
              You have not joined any tournaments yet
            </p>
            <p className="text-xs text-slate-500">
              Pick an open Free Fire MAX match from the Play tab.
            </p>
            <button
              type="button"
              onClick={onGoArenas}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm transition-colors cursor-pointer"
            >
              Browse Free Arenas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {joinedTournaments.map((t) => {
              const reg = registrations[t.tournamentId];
              const sub = verificationByTournament[t.tournamentId];
              return (
                <div
                  key={t.tournamentId}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-green-700 font-medium">
                        {t.game} · {t.mode} · {t.map}
                      </p>
                      <h4 className="font-display text-xl font-bold text-slate-900">{t.title}</h4>
                      <p className="text-xs text-slate-500 font-mono">
                        {formatScheduleDate(t.scheduledAt)}
                      </p>
                    </div>
                    {reg.status === 'approved' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Slot #{reg.slotNumber}
                      </span>
                    ) : reg.status === 'rejected' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 shrink-0">
                        <XCircle className="w-4 h-4" />
                        Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 shrink-0">
                        <Clock className="w-4 h-4" />
                        Pending
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-500 space-y-1 pt-2 border-t border-slate-200">
                    <div>
                      IGN: <strong className="text-slate-800">{reg.playerIgn}</strong> · UID:{' '}
                      <span className="font-mono text-slate-800">{reg.gameUid}</span>
                    </div>
                    {reg.teamName && (
                      <div>
                        Squad: <strong className="text-slate-800">{reg.teamName}</strong>
                        {reg.teammates.length > 0 ? ` (${reg.teammates.join(', ')})` : ''}
                      </div>
                    )}
                  </div>

                  {/* Result Submission Status Banner */}
                  {sub && (
                    <div
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                        sub.status === 'verified'
                          ? 'bg-green-50 border-green-200 text-green-800'
                          : sub.status === 'rejected'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-bold">
                          Result Status:{' '}
                          {sub.status === 'verified'
                            ? 'Approved'
                            : sub.status === 'rejected'
                            ? 'Rejected'
                            : 'Pending'}
                        </p>
                        {sub.status === 'verified' && (
                          <p className="text-[11px] font-medium">
                            Verified: Rank #{sub.verifiedPlacement ?? sub.placement} ·{' '}
                            {sub.verifiedKills ?? sub.kills} Kills
                            {sub.isWinner ? ' · Winner' : ''}
                          </p>
                        )}
                        {sub.adminNote && (
                          <p className="text-[11px] truncate">Note: {sub.adminNote}</p>
                        )}
                      </div>
                      {sub.screenshotDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: sub.screenshotDataUrl as string,
                              title: sub.tournamentTitle,
                              subtitle:
                                sub.status === 'verified'
                                  ? `Approved · Rank #${sub.verifiedPlacement ?? sub.placement} · ${sub.verifiedKills ?? sub.kills} Kills`
                                  : sub.status === 'rejected'
                                  ? 'Rejected'
                                  : 'Pending Admin Review',
                            })
                          }
                          className="shrink-0 min-h-[34px] px-2.5 rounded-lg bg-white border border-slate-200 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer hover:border-green-500 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Proof
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectTournament(t)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-green-50 border border-green-200 hover:bg-green-600 hover:border-green-600 text-green-700 hover:text-white font-extrabold text-xs transition-colors cursor-pointer"
                    >
                      {reg.status === 'approved' ? 'Open Room ID & Pass' : 'View Match Details'}
                    </button>
                    {!sub ? (
                      <button
                        type="button"
                        onClick={() => openUploadModal(t)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                        Upload Result Screenshot
                      </button>
                    ) : (
                      <div className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs inline-flex items-center justify-center gap-1.5">
                        {sub.status === 'verified' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                            Result Approved
                          </>
                        ) : sub.status === 'rejected' ? (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            Result Rejected
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            Screenshot Pending
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Completed Match History */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <History className="w-5 h-5 text-green-700" />
          <h3 className="font-display text-2xl font-bold text-slate-900">Match History</h3>
        </div>

        {historyRows.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No completed match scorecards recorded yet for your account.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-3">Tournament</th>
                  <th className="py-2.5 px-3">Game</th>
                  <th className="py-2.5 px-3 text-right">Rank</th>
                  <th className="py-2.5 px-3 text-right">Kills</th>
                  <th className="py-2.5 px-3 text-right">Points</th>
                  <th className="py-2.5 pl-3 text-right">Winner Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {historyRows.map((row) => (
                  <tr key={`${row.tournamentId}_${row.resultId}`}>
                    <td className="py-3 pr-3 font-semibold text-slate-900">{row.tournamentTitle}</td>
                    <td className="py-3 px-3 text-xs text-slate-800">{row.game}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      #{row.placement}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-green-700">
                      <span className="inline-flex items-center gap-1">
                        <Crosshair className="w-3.5 h-3.5" />
                        {row.kills}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-amber-700">
                      {row.totalPoints}
                    </td>
                    <td className="py-3 pl-3 text-right text-xs">
                      {row.verifiedWinner ? (
                        <span className="inline-flex items-center gap-1 text-green-700 font-semibold">
                          <BadgeCheck className="w-4 h-4" />
                          Verified Winner
                        </span>
                      ) : (
                        <span className="text-slate-500">{row.sponsorAward || 'Ranked'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Result Screenshot Submissions List */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <ShieldCheck className="w-5 h-5 text-green-700" />
          <h3 className="font-display text-2xl font-bold text-slate-900">
            My Result Screenshot Submissions
          </h3>
        </div>

        {verifications.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No result screenshots submitted yet. Tap &ldquo;Upload Result Screenshot&rdquo; on any registered match above.
          </p>
        ) : (
          <div className="space-y-3">
            {verifications.map((v) => {
              const statusLabel =
                v.status === 'verified'
                  ? 'Approved'
                  : v.status === 'rejected'
                  ? 'Rejected'
                  : 'Pending';
              const statusClass =
                v.status === 'verified'
                  ? 'bg-green-100 text-green-800 border-green-200'
                  : v.status === 'rejected'
                  ? 'bg-rose-100 text-rose-700 border-rose-200'
                  : 'bg-amber-100 text-amber-800 border-amber-200';

              return (
                <div
                  key={v.verificationId}
                  className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  {v.screenshotDataUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          src: v.screenshotDataUrl as string,
                          title: v.tournamentTitle,
                          subtitle:
                            v.status === 'verified'
                              ? `Approved · Rank #${v.verifiedPlacement ?? v.placement} · ${v.verifiedKills ?? v.kills} Kills`
                              : `${statusLabel} · Claimed #${v.placement} · ${v.kills} Kills`,
                        })
                      }
                      className="w-full sm:w-28 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 relative cursor-pointer hover:border-green-500 transition-colors"
                      aria-label={`Preview screenshot for ${v.tournamentTitle}`}
                    >
                      <img
                        src={v.screenshotDataUrl}
                        alt={`Result screenshot for ${v.tournamentTitle}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="w-full sm:w-28 h-20 rounded-lg border border-dashed border-slate-300 bg-slate-50 shrink-0 flex items-center justify-center text-slate-400">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900 truncate">{v.tournamentTitle}</p>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${statusClass}`}
                      >
                        {statusLabel}
                      </span>
                      {v.status === 'verified' && v.isWinner && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                          <Trophy className="w-3 h-3" />
                          Winner
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      {v.game} · Claimed: Rank #{v.placement}, {v.kills} Kills (unverified)
                    </p>
                    {v.status === 'verified' && (
                      <p className="text-xs font-semibold text-green-700">
                        Admin Verified: Rank #{v.verifiedPlacement ?? v.placement} ·{' '}
                        {v.verifiedKills ?? v.kills} Kills
                        {v.leaderboardUpdated ? ' · Leaderboard Updated' : ''}
                      </p>
                    )}
                    <p className="text-xs text-slate-500 break-all">Proof: {v.proofReference}</p>
                    {v.adminNote && (
                      <p className="text-xs text-slate-800 font-medium">
                        Admin Note: {v.adminNote}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Upload Result Screenshot Modal */}
      {uploadTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 sm:p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-screenshot-title"
        >
          <div className="w-full max-w-lg max-h-[90svh] overflow-y-auto overscroll-contain bg-white border-2 border-green-200 rounded-t-3xl sm:rounded-3xl shadow-lg">
            <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-green-700">
                  Free Fire MAX Result Submission
                </p>
                <h3
                  id="upload-screenshot-title"
                  className="font-display text-xl font-bold text-slate-900 mt-0.5"
                >
                  {uploadTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeUploadModal}
                disabled={submittingProof}
                className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="Close upload modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitScreenshot} className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Upload a clear Free Fire MAX Custom Room result screenshot (JPG, JPEG, or PNG).
                Your claimed stats are never auto-trusted — Admin verifies kills, placement, and
                winner before updating the leaderboard.
              </div>

              {/* File Picker + Live Preview */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-800">
                  Result Screenshot (JPG / JPEG / PNG)
                </label>

                {selectedScreenshot ? (
                  <div className="space-y-2">
                    <div className="rounded-xl overflow-hidden border-2 border-green-300 bg-slate-900">
                      <img
                        src={selectedScreenshot.dataUrl}
                        alt="Result screenshot preview"
                        className="w-full max-h-64 object-contain mx-auto"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                      <span className="truncate font-medium">
                        {selectedScreenshot.fileName} ({selectedScreenshot.approxKb} KB)
                      </span>
                      <label className="shrink-0 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200 text-green-700 font-bold cursor-pointer hover:bg-green-100 transition-colors">
                        Change
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                          onChange={handleScreenshotChange}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-green-300 bg-green-50/40 hover:bg-green-50 cursor-pointer transition-colors text-center">
                    <ImagePlus className="w-8 h-8 text-green-600" />
                    <span className="text-sm font-bold text-slate-900">
                      {processingImage ? 'Preparing preview...' : 'Tap to Choose Screenshot'}
                    </span>
                    <span className="text-xs text-slate-500">
                      Supports JPG, JPEG, PNG (max 10 MB, compressed automatically)
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      onChange={handleScreenshotChange}
                      disabled={processingImage}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              {/* Claimed Stats (Unverified) */}
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    Your Rank Claim (#1–100)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={claimPlacement}
                    onChange={(e) => setClaimPlacement(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 font-mono"
                    required
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    Your Kills Claim (0–100)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={claimKills}
                    onChange={(e) => setClaimKills(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 font-mono"
                    required
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-slate-700">
                  Optional Note / Room ID Reference
                </span>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.proofRefMax}
                  value={proofNote}
                  onChange={(e) => setProofNote(e.target.value)}
                  placeholder="e.g. Room #123456 · Squad match final scoreboard"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900"
                />
              </label>

              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {uploadError}
                </div>
              )}
              {uploadSuccess && (
                <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs font-semibold text-green-800">
                  {uploadSuccess}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeUploadModal}
                  disabled={submittingProof}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedScreenshot || processingImage || submittingProof}
                  className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submittingProof ? 'Submitting...' : 'Submit Screenshot for Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-size Screenshot Preview Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{previewImage.title}</p>
                {previewImage.subtitle && (
                  <p className="text-xs text-slate-500 truncate">{previewImage.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="Close screenshot preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 p-2">
              <img
                src={previewImage.src}
                alt={previewImage.title}
                className="w-full max-h-[75svh] object-contain mx-auto"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

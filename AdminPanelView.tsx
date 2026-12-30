import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Ban,
  BadgeCheck,
  Bell,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  Gift,
  KeyRound,
  LifeBuoy,
  Lock,
  Megaphone,
  Pencil,
  PlusCircle,
  Settings2,
  Shield,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLoginCard } from './AdminLoginCard';
import { useAuth } from '../context/AuthContext';
import {
  PublishResultEntry,
  createSponsorship,
  createTournament,
  creditPlayerWalletAdmin,
  deleteNotification,
  deleteSponsorship,
  deleteTournamentAdmin,
  fetchAllPublicProfilesAdmin,
  fetchAllUsersAdmin,
  fetchAllWalletsAdmin,
  fetchRoomCredentials,
  fetchTournamentRegistrationsAdmin,
  publishNotification,
  publishTournamentResults,
  reviewReferralAdmin,
  reviewRegistration,
  reviewWalletTransactionAdmin,
  reviewWinnerVerification,
  saveRewardConfig,
  saveRoomCredentials,
  seedFreeToPlayArena,
  setPlayerAccountStatusAdmin,
  subscribeAllReferralsAdmin,
  subscribeAllSupportTicketsAdmin,
  subscribeAllWalletTransactionsAdmin,
  subscribeAllWinnerVerificationsAdmin,
  toggleSponsorshipActive,
  updateMerchantUpiIdAdmin,
  updateSupportTicketAdmin,
  updateTournamentAdmin,
  updateTournamentStatus,
} from '../services/esportsService';
import {
  ASSETS,
  AppRewardConfig,
  GAME_MAPS,
  GameTitle,
  MatchEntryType,
  MatchMode,
  NotificationAudience,
  NotificationCategory,
  NotificationItem,
  PublicProfile,
  REFERRAL_REWARD_COINS,
  ReferralRecord,
  Registration,
  SponsorGameFocus,
  SponsorPlacement,
  SponsorTier,
  Sponsorship,
  SupportStatus,
  SupportTicket,
  Tournament,
  TournamentStatus,
  UserPrivateProfile,
  VALIDATION_LIMITS,
  VerificationStatus,
  PlayerWallet,
  WalletTransaction,
  WinnerVerification,
  formatScheduleDate,
  formatTimestamp,
  getPlacementPoints,
  isPaidTournament,
  isValidUpiId,
} from '../types/esports';
import { ResilientImage } from './ResilientImage';

interface AdminPanelViewProps {
  tournaments: Tournament[];
  sponsors: Sponsorship[];
  notifications: NotificationItem[];
  rewardConfig: AppRewardConfig;
}

interface EditableResultRow {
  userId: string;
  playerIgn: string;
  teamName: string;
  placement: number;
  kills: number;
  sponsorAward: string;
  verifiedWinner: boolean;
}

export function AdminPanelView({
  tournaments,
  sponsors,
  notifications,
  rewardConfig,
}: AdminPanelViewProps) {
  const { user, isSuperAdmin } = useAuth();
  const [adminTab, setAdminTab] = useState<
    | 'tournaments'
    | 'players'
    | 'accounts'
    | 'results'
    | 'wallet'
    | 'referrals'
    | 'rewards'
    | 'sponsors'
    | 'support'
  >('tournaments');

  // Create Free / Paid Tournament form
  const [title, setTitle] = useState('');
  const [game, setGame] = useState<GameTitle>('Free Fire MAX');
  const [mode, setMode] = useState<MatchMode>('Squad');
  const [map, setMap] = useState('Bermuda');
  const [entryType, setEntryType] = useState<MatchEntryType>('free');
  const [entryFeeInput, setEntryFeeInput] = useState('10');
  const [perKillInput, setPerKillInput] = useState('0');
  const [winnerPrizeInput, setWinnerPrizeInput] = useState('10');
  const [sponsorName, setSponsorName] = useState('');
  const [rewardSummary, setRewardSummary] = useState(
    'Proposed Free Winner Reward 10 Coins + Season Points'
  );
  const [maxSlots, setMaxSlots] = useState('48');
  const [scheduledAt, setScheduledAt] = useState(() =>
    new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 16)
  );
  const [rules, setRules] = useState(
    'Strictly free-to-play mobile tournament. No emulators or teaming. Join custom room 10 minutes before match start.'
  );
  const [creating, setCreating] = useState(false);
  const [adminMsg, setAdminMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Room ID/Pass Editor
  const [roomTournamentId, setRoomTournamentId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [serverRegion, setServerRegion] = useState('India');
  const [roomNotes, setRoomNotes] = useState('');
  const [roomReleased, setRoomReleased] = useState(true);
  const [savingRoom, setSavingRoom] = useState(false);

  // Player Approvals
  const [regTournamentId, setRegTournamentId] = useState('');
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);

  // Publish Results & Winner Verification Queue
  const [resTournamentId, setResTournamentId] = useState('');
  const [resultRows, setResultRows] = useState<EditableResultRow[]>([]);
  const [publishingResults, setPublishingResults] = useState(false);
  const [verifications, setVerifications] = useState<WinnerVerification[]>([]);
  const [verificationNotes, setVerificationNotes] = useState<Record<string, string>>({});
  const [verificationFilter, setVerificationFilter] = useState<
    'all' | 'pending_review' | 'verified' | 'rejected'
  >('pending_review');
  const [verificationEdits, setVerificationEdits] = useState<
    Record<string, { placement: string; kills: string; isWinner: boolean }>
  >({});
  const [processingVerId, setProcessingVerId] = useState<string | null>(null);
  const [previewShot, setPreviewShot] = useState<{
    src: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  // Proposed Reward Config & Legal Lock + AdMob
  const [freeRewardInput, setFreeRewardInput] = useState('10');
  const [paidEntryInput, setPaidEntryInput] = useState('10');
  const [paidPerKillInput, setPaidPerKillInput] = useState('10');
  const [paidBonusInput, setPaidBonusInput] = useState('10');
  const [paidLockedInput, setPaidLockedInput] = useState(true);
  const [realMoneyEnabledInput, setRealMoneyEnabledInput] = useState(false);
  const [legalReasonInput, setLegalReasonInput] = useState('');
  const [adMobEnabledInput, setAdMobEnabledInput] = useState(true);
  const [adMobBannerInput, setAdMobBannerInput] = useState('');
  const [adMobInterstitialInput, setAdMobInterstitialInput] = useState('');
  const [merchantUpiInput, setMerchantUpiInput] = useState('');
  const [merchantQrUrl, setMerchantQrUrl] = useState('');
  const [apkUrlInput, setApkUrlInput] = useState('');
  const [apkVersionInput, setApkVersionInput] = useState('v1.0.0');
  const [youtubeLiveUrlInput, setYoutubeLiveUrlInput] = useState('');
  const [youtubeLiveLabelInput, setYoutubeLiveLabelInput] = useState('LIVE STREAM');
  const [savingMerchantUpi, setSavingMerchantUpi] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  // Edit / Delete Tournament state
  const [editingTourn, setEditingTourn] = useState<Tournament | null>(null);
  const [savingEditTourn, setSavingEditTourn] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Sponsorships & Ads Form
  const [brandName, setBrandName] = useState('');
  const [tagline, setTagline] = useState('');
  const [tier, setTier] = useState<SponsorTier>('Official Partner');
  const [placement, setPlacement] = useState<SponsorPlacement>('arena_banner');
  const [gameFocus, setGameFocus] = useState<SponsorGameFocus>('All Games');
  const [rewardPerk, setRewardPerk] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Visit Partner');
  const [targetUrl, setTargetUrl] = useState('https://');
  const [creatingSponsor, setCreatingSponsor] = useState(false);

  // Notifications Broadcast Form
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifCategory, setNotifCategory] = useState<NotificationCategory>('Tournament');
  const [notifAudience, setNotifAudience] = useState<NotificationAudience>('all');
  const [sendingNotif, setSendingNotif] = useState(false);

  // Support Tickets
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  // Active Wallet & UPI Payouts Admin State
  const [walletTxs, setWalletTxs] = useState<WalletTransaction[]>([]);
  const [playersList, setPlayersList] = useState<PublicProfile[]>([]);
  const [privateUsersList, setPrivateUsersList] = useState<UserPrivateProfile[]>([]);
  const [walletsMap, setWalletsMap] = useState<Record<string, PlayerWallet>>({});
  const [updatingAccountUid, setUpdatingAccountUid] = useState<string | null>(null);
  const [walletFilter, setWalletFilter] = useState<'pending_verification' | 'all'>(
    'pending_verification'
  );
  const [txNotes, setTxNotes] = useState<Record<string, string>>({});
  const [creditTargetUid, setCreditTargetUid] = useState('');
  const [creditCustomUid, setCreditCustomUid] = useState('');
  const [creditCustomIgn, setCreditCustomIgn] = useState('');
  const [creditAmount, setCreditAmount] = useState('10');
  const [creditRef, setCreditRef] = useState('Verified Free Match Winner Reward');
  const [creditNote, setCreditNote] = useState('');
  const [creditingWallet, setCreditingWallet] = useState(false);

  // Referrals Admin State (10 coins per verified player)
  const [referralsList, setReferralsList] = useState<ReferralRecord[]>([]);
  const [referralFilter, setReferralFilter] = useState<'pending_verification' | 'all'>(
    'pending_verification'
  );
  const [referralNotes, setReferralNotes] = useState<Record<string, string>>({});
  const [reviewingRefId, setReviewingRefId] = useState<string | null>(null);

  useEffect(() => {
    setMap(GAME_MAPS[game][0]);
  }, [game]);

  useEffect(() => {
    setFreeRewardInput(String(rewardConfig.freeWinnerRewardProposal));
    setCreditAmount(String(rewardConfig.freeWinnerRewardProposal));
    setPaidEntryInput(String(rewardConfig.paidEntryProposal));
    setPaidPerKillInput(String(rewardConfig.paidPerKillProposal));
    setPaidBonusInput(String(rewardConfig.paidWinnerBonusProposal));
    setPaidLockedInput(rewardConfig.paidSectionLocked);
    setRealMoneyEnabledInput(Boolean(rewardConfig.realMoneyEnabled ?? false));
    setLegalReasonInput(rewardConfig.legalLockReason);
    setAdMobEnabledInput(rewardConfig.adMobEnabled);
    setAdMobBannerInput(rewardConfig.adMobBannerUnitId || '');
    setAdMobInterstitialInput(rewardConfig.adMobInterstitialUnitId || '');
    setMerchantUpiInput(rewardConfig.merchantUpiId || '');
    setApkUrlInput(rewardConfig.apkDownloadUrl || '');
    setApkVersionInput(rewardConfig.apkVersion || 'v1.0.0');
    setYoutubeLiveUrlInput(rewardConfig.youtubeLiveUrl || '');
    setYoutubeLiveLabelInput(rewardConfig.youtubeLiveLabel || 'LIVE STREAM');
  }, [rewardConfig]);

  useEffect(() => {
    const cleanUpi = merchantUpiInput.trim();
    if (!isValidUpiId(cleanUpi)) {
      setMerchantQrUrl('');
      return;
    }
    let cancelled = false;
    const upiUri = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(
      "Legend's eSports"
    )}&cu=INR`;
    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 2,
      color: { dark: '#0B1F12', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setMerchantQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setMerchantQrUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [merchantUpiInput]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    const unsubVer = subscribeAllWinnerVerificationsAdmin(setVerifications);
    const unsubTickets = subscribeAllSupportTicketsAdmin(setSupportTickets);
    const unsubWallet = subscribeAllWalletTransactionsAdmin(setWalletTxs);
    const unsubRefs = subscribeAllReferralsAdmin(setReferralsList);
    fetchAllPublicProfilesAdmin()
      .then((list) => {
        setPlayersList(list);
        if (list.length > 0) {
          setCreditTargetUid((prev) => prev || list[0].uid);
        }
      })
      .catch(() => {});
    fetchAllUsersAdmin()
      .then(setPrivateUsersList)
      .catch(() => {});
    fetchAllWalletsAdmin()
      .then(setWalletsMap)
      .catch(() => {});
    return () => {
      unsubVer();
      unsubTickets();
      unsubWallet();
      unsubRefs();
    };
  }, [isSuperAdmin]);

  useEffect(() => {
    if (tournaments.length > 0) {
      if (!roomTournamentId) setRoomTournamentId(tournaments[0].tournamentId);
      if (!regTournamentId) setRegTournamentId(tournaments[0].tournamentId);
      if (!resTournamentId) {
        const activeOrLast =
          tournaments.find((t) => t.status !== 'completed') || tournaments[0];
        setResTournamentId(activeOrLast.tournamentId);
      }
    }
  }, [tournaments, roomTournamentId, regTournamentId, resTournamentId]);

  useEffect(() => {
    if (!roomTournamentId || !isSuperAdmin) return;
    fetchRoomCredentials(roomTournamentId)
      .then((creds) => {
        if (creds) {
          setRoomId(creds.roomId);
          setRoomPassword(creds.roomPassword);
          setServerRegion(creds.serverRegion);
          setRoomNotes(creds.notes || '');
          setRoomReleased(creds.isReleased);
        } else {
          setRoomId('');
          setRoomPassword('');
          setServerRegion('India');
          setRoomNotes('');
          setRoomReleased(true);
        }
      })
      .catch(() => {});
  }, [roomTournamentId, isSuperAdmin]);

  const loadRegistrations = async (tId: string) => {
    if (!tId) return;
    setLoadingRegs(true);
    try {
      const list = await fetchTournamentRegistrationsAdmin(tId);
      setRegistrations(list);
    } finally {
      setLoadingRegs(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin && regTournamentId && adminTab === 'players') {
      void loadRegistrations(regTournamentId);
    }
  }, [isSuperAdmin, regTournamentId, adminTab]);

  useEffect(() => {
    if (!isSuperAdmin || !resTournamentId || adminTab !== 'results') return;
    fetchTournamentRegistrationsAdmin(resTournamentId).then((regs) => {
      const approved = regs.filter((r) => r.status === 'approved');
      setResultRows(
        approved.map((r, i) => ({
          userId: r.userId,
          playerIgn: r.playerIgn,
          teamName: r.teamName || '',
          placement: i + 1,
          kills: 0,
          sponsorAward:
            i === 0 ? `Winner ${rewardConfig.freeWinnerRewardProposal} Coins Proposal` : '',
          verifiedWinner: i === 0,
        }))
      );
    });
  }, [isSuperAdmin, resTournamentId, adminTab, rewardConfig.freeWinnerRewardProposal]);

  if (!isSuperAdmin || !user) {
    return <AdminLoginCard />;
  }

  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setCreating(true);
    try {
      await createTournament({
        title,
        game,
        mode,
        map,
        entryType,
        entryFee: entryType === 'paid' ? Number(entryFeeInput) || 10 : 0,
        perKillReward: Number(perKillInput) || 0,
        winnerPrize: Number(winnerPrizeInput) || 0,
        sponsorName,
        rewardSummary,
        maxSlots: Number(maxSlots),
        scheduledAt,
        rules,
        adminUid: user.uid,
      });
      setTitle('');
      setSponsorName('');
      setAdminMsg({
        type: 'ok',
        text:
          entryType === 'paid'
            ? 'Paid match published to Play Dashboard and Schedule.'
            : 'Free tournament published to Play Dashboard and My Matches.',
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to create tournament.',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEditedTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTourn) return;
    setAdminMsg(null);
    setSavingEditTourn(true);
    const editEntryType: MatchEntryType = isPaidTournament(editingTourn) ? 'paid' : 'free';
    try {
      await updateTournamentAdmin({
        tournamentId: editingTourn.tournamentId,
        title: editingTourn.title,
        game: editingTourn.game,
        mode: editingTourn.mode,
        map: editingTourn.map,
        entryType: editEntryType,
        entryFee: editEntryType === 'paid' ? editingTourn.entryFee ?? 10 : 0,
        perKillReward: editingTourn.perKillReward ?? 0,
        winnerPrize: editingTourn.winnerPrize ?? 10,
        sponsorName: editingTourn.sponsorName || '',
        rewardSummary: editingTourn.rewardSummary,
        maxSlots: editingTourn.maxSlots,
        joinedCount: editingTourn.joinedCount,
        scheduledAt: editingTourn.scheduledAt,
        status: editingTourn.status,
        rules: editingTourn.rules,
      });
      setEditingTourn(null);
      setAdminMsg({ type: 'ok', text: `Tournament "${editingTourn.title}" updated.` });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update tournament.',
      });
    } finally {
      setSavingEditTourn(false);
    }
  };

  const handleDeleteTournament = async (tournament: Tournament) => {
    setAdminMsg(null);
    try {
      await deleteTournamentAdmin(tournament.tournamentId);
      setConfirmDeleteId(null);
      if (editingTourn?.tournamentId === tournament.tournamentId) setEditingTourn(null);
      setAdminMsg({ type: 'ok', text: `Tournament "${tournament.title}" deleted.` });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to delete tournament.',
      });
    }
  };

  const handleToggleAccountStatus = async (
    targetUid: string,
    targetIgn: string,
    nextStatus: 'active' | 'suspended'
  ) => {
    setAdminMsg(null);
    setUpdatingAccountUid(targetUid);
    try {
      await setPlayerAccountStatusAdmin(targetUid, nextStatus);
      setPrivateUsersList((prev) =>
        prev.map((u) => (u.uid === targetUid ? { ...u, accountStatus: nextStatus } : u))
      );
      setPlayersList((prev) =>
        prev.map((p) => (p.uid === targetUid ? { ...p, accountStatus: nextStatus } : p))
      );
      setAdminMsg({
        type: 'ok',
        text: `Player "${targetIgn}" marked as ${nextStatus}.`,
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update player status.',
      });
    } finally {
      setUpdatingAccountUid(null);
    }
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomTournamentId) return;
    setAdminMsg(null);
    setSavingRoom(true);
    try {
      await saveRoomCredentials(roomTournamentId, {
        roomId,
        roomPassword,
        serverRegion,
        notes: roomNotes,
        isReleased: roomReleased,
      });
      setAdminMsg({
        type: 'ok',
        text: 'Room ID & Password saved. Approved players can view them immediately.',
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save room credentials.',
      });
    } finally {
      setSavingRoom(false);
    }
  };

  const handleReviewReg = async (reg: Registration, decision: 'approved' | 'rejected') => {
    setAdminMsg(null);
    const approvedCount = registrations.filter((r) => r.status === 'approved').length;
    try {
      await reviewRegistration({
        tournamentId: reg.tournamentId,
        registration: reg,
        decision,
        assignedSlot: approvedCount + 1,
      });
      await loadRegistrations(reg.tournamentId);
      setAdminMsg({
        type: 'ok',
        text:
          decision === 'approved'
            ? `Approved ${reg.playerIgn} at Slot #${approvedCount + 1}.`
            : `Rejected ${reg.playerIgn}.`,
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to review registration.',
      });
    }
  };

  const handlePublishResults = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetTourn = tournaments.find((t) => t.tournamentId === resTournamentId);
    if (!targetTourn) return;

    setAdminMsg(null);
    setPublishingResults(true);
    try {
      const entries: PublishResultEntry[] = resultRows.map((row) => {
        const placementPoints = getPlacementPoints(row.placement);
        const killPoints = row.kills * 2;
        return {
          userId: row.userId,
          playerIgn: row.playerIgn,
          teamName: row.teamName || undefined,
          placement: Number(row.placement),
          kills: Number(row.kills),
          placementPoints,
          killPoints,
          totalPoints: placementPoints + killPoints,
          sponsorAward: row.sponsorAward || undefined,
          verifiedWinner: row.verifiedWinner,
        };
      });

      await publishTournamentResults({
        tournament: targetTourn,
        entries,
        adminUid: user.uid,
      });
      setAdminMsg({
        type: 'ok',
        text: 'Official results published with kill tracking and Season Ranking updated.',
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to publish results.',
      });
    } finally {
      setPublishingResults(false);
    }
  };

  const getVerificationEdit = (ver: WinnerVerification) => {
    const saved = verificationEdits[ver.verificationId];
    if (saved) return saved;
    const basePlacement = ver.verifiedPlacement ?? ver.placement;
    const baseKills = ver.verifiedKills ?? ver.kills;
    const baseWinner = ver.isWinner ?? basePlacement === 1;
    return {
      placement: String(basePlacement),
      kills: String(baseKills),
      isWinner: baseWinner,
    };
  };

  const updateVerificationEdit = (
    ver: WinnerVerification,
    patch: Partial<{ placement: string; kills: string; isWinner: boolean }>
  ) => {
    const current = getVerificationEdit(ver);
    setVerificationEdits((prev) => ({
      ...prev,
      [ver.verificationId]: { ...current, ...patch },
    }));
  };

  const handleReviewVerification = async (
    ver: WinnerVerification,
    status: VerificationStatus,
    creditReward = false
  ) => {
    if (!user || processingVerId) return;
    setAdminMsg(null);
    setProcessingVerId(ver.verificationId);
    const edit = getVerificationEdit(ver);
    const verifiedPlacement = Math.min(
      100,
      Math.max(1, Math.round(Number(edit.placement) || 1))
    );
    const verifiedKills = Math.min(
      100,
      Math.max(0, Math.round(Number(edit.kills) || 0))
    );
    const isWinner = Boolean(edit.isWinner);

    try {
      const outcome = await reviewWinnerVerification({
        verification: ver,
        status,
        adminNote: verificationNotes[ver.verificationId] || '',
        adminUid: user.uid,
        verifiedPlacement,
        verifiedKills,
        isWinner,
      });

      if (status === 'verified' && creditReward && ver.proposedRewardAmount > 0) {
        await creditPlayerWalletAdmin({
          userId: ver.userId,
          userIgn: ver.playerIgn,
          amount: ver.proposedRewardAmount,
          referenceCode: `Winner · ${ver.tournamentTitle}`,
          note:
            verificationNotes[ver.verificationId] ||
            `Verified Rank #${verifiedPlacement} (${verifiedKills} Kills)`,
          tournamentId: ver.tournamentId,
          adminUid: user.uid,
        });
        setAdminMsg({
          type: 'ok',
          text: `Approved ${ver.playerIgn} (Rank #${verifiedPlacement}, ${verifiedKills} Kills, ${outcome.totalPoints} pts), leaderboard updated, and ${ver.proposedRewardAmount} Coins credited.`,
        });
      } else if (status === 'verified') {
        setAdminMsg({
          type: 'ok',
          text: `Approved ${ver.playerIgn} — Rank #${verifiedPlacement}, ${verifiedKills} Kills (${outcome.totalPoints} pts)${isWinner ? ' [Winner]' : ''}. Saved to Firebase and leaderboard updated.`,
        });
      } else {
        setAdminMsg({
          type: 'ok',
          text: `Result submission for ${ver.playerIgn} marked as rejected.`,
        });
      }
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update verification.',
      });
    } finally {
      setProcessingVerId(null);
    }
  };

  const handleReviewWalletTx = async (
    tx: WalletTransaction,
    decision: 'approved' | 'rejected'
  ) => {
    setAdminMsg(null);
    try {
      await reviewWalletTransactionAdmin({
        tx,
        decision,
        adminNote: txNotes[tx.txId] || tx.note || '',
        adminUid: user.uid,
      });
      setAdminMsg({
        type: 'ok',
        text: `${tx.type.replace('_', ' ')} of ₹${tx.amount} for ${tx.userIgn} ${decision}.`,
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to process wallet transaction.',
      });
    }
  };

  const handleSaveMerchantUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setSavingMerchantUpi(true);
    try {
      await updateMerchantUpiIdAdmin({
        currentConfig: rewardConfig,
        merchantUpiId: merchantUpiInput,
        adminUid: user.uid,
      });
      setAdminMsg({
        type: 'ok',
        text: `Official Deposit UPI ID updated to ${merchantUpiInput.trim()}.`,
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update Deposit UPI ID.',
      });
    } finally {
      setSavingMerchantUpi(false);
    }
  };

  const handleDirectWalletCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    const targetPlayer = playersList.find((p) => p.uid === creditTargetUid);
    const finalUid = creditTargetUid === '__custom__' ? creditCustomUid.trim() : creditTargetUid;
    const finalIgn =
      creditTargetUid === '__custom__'
        ? creditCustomIgn.trim() || 'Player'
        : targetPlayer?.ign || 'Player';

    if (!finalUid) {
      setAdminMsg({ type: 'err', text: 'Select a player or enter a valid player UID.' });
      return;
    }

    setCreditingWallet(true);
    try {
      await creditPlayerWalletAdmin({
        userId: finalUid,
        userIgn: finalIgn,
        amount: Number(creditAmount),
        referenceCode: creditRef,
        note: creditNote,
        adminUid: user.uid,
      });
      setCreditNote('');
      setAdminMsg({
        type: 'ok',
        text: `Credited ₹${Math.round(Number(creditAmount))} to ${finalIgn}'s wallet.`,
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to credit player wallet.',
      });
    } finally {
      setCreditingWallet(false);
    }
  };

  const handleSaveRewardConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setSavingConfig(true);
    try {
      await saveRewardConfig({
        freeWinnerRewardProposal: Number(freeRewardInput),
        paidEntryProposal: Number(paidEntryInput),
        paidPerKillProposal: Number(paidPerKillInput),
        paidWinnerBonusProposal: Number(paidBonusInput),
        paidSectionLocked: paidLockedInput,
        realMoneyEnabled: realMoneyEnabledInput,
        legalLockReason: legalReasonInput,
        adMobEnabled: adMobEnabledInput,
        adMobBannerUnitId: adMobBannerInput,
        adMobInterstitialUnitId: adMobInterstitialInput,
        merchantUpiId: merchantUpiInput,
        apkDownloadUrl: apkUrlInput,
        apkVersion: apkVersionInput,
        youtubeLiveUrl: youtubeLiveUrlInput,
        youtubeLiveLabel: youtubeLiveLabelInput,
        adminUid: user.uid,
      });
      setAdminMsg({
        type: 'ok',
        text: 'Reward proposals, YouTube Live link, UPI config, legal lock notice, and AdMob settings synced to Cloud Firestore.',
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save reward configuration.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setCreatingSponsor(true);
    try {
      await createSponsorship({
        brandName,
        tagline,
        tier,
        placement,
        gameFocus,
        rewardPerk,
        ctaLabel,
        targetUrl,
        adminUid: user.uid,
      });
      setBrandName('');
      setTagline('');
      setRewardPerk('');
      setTargetUrl('https://');
      setAdminMsg({ type: 'ok', text: 'Sponsorship / advertisement published.' });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to create sponsorship.',
      });
    } finally {
      setCreatingSponsor(false);
    }
  };

  const handleBroadcastNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setSendingNotif(true);
    try {
      await publishNotification({
        title: notifTitle,
        message: notifMessage,
        category: notifCategory,
        audience: notifAudience,
        adminUid: user.uid,
      });
      setNotifTitle('');
      setNotifMessage('');
      setAdminMsg({ type: 'ok', text: 'Notification broadcast published to players.' });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to publish notification.',
      });
    } finally {
      setSendingNotif(false);
    }
  };

  const handleUpdateTicket = async (ticket: SupportTicket, status: SupportStatus) => {
    setAdminMsg(null);
    try {
      await updateSupportTicketAdmin({
        ticketId: ticket.ticketId,
        status,
        adminReply: ticketReplies[ticket.ticketId] ?? ticket.adminReply ?? '',
      });
      setAdminMsg({
        type: 'ok',
        text: `Support ticket "${ticket.subject}" updated to ${status}.`,
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update support ticket.',
      });
    }
  };

  const handleReviewReferral = async (
    referral: ReferralRecord,
    decision: 'approved' | 'rejected'
  ) => {
    if (!user) return;
    setAdminMsg(null);
    setReviewingRefId(referral.referralId);
    try {
      await reviewReferralAdmin({
        referral,
        decision,
        adminNote: referralNotes[referral.referralId] || '',
        adminUid: user.uid,
      });
      setReferralNotes((prev) => {
        const next = { ...prev };
        delete next[referral.referralId];
        return next;
      });
      setAdminMsg({
        type: 'ok',
        text:
          decision === 'approved'
            ? `Approved! Credited +${REFERRAL_REWARD_COINS} coins to ${referral.referrerIgn} for inviting ${referral.referredIgn}.`
            : `Rejected referral from ${referral.referredIgn}.`,
      });
    } catch (err) {
      setAdminMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to review referral.',
      });
    } finally {
      setReviewingRefId(null);
    }
  };

  const pendingVerificationsCount = verifications.filter(
    (v) => v.status === 'pending_review'
  ).length;
  const pendingWalletCount = walletTxs.filter(
    (t) => t.status === 'pending_verification'
  ).length;
  const pendingReferralsCount = referralsList.filter(
    (r) => r.status === 'pending_verification'
  ).length;
  const displayedReferrals =
    referralFilter === 'pending_verification'
      ? referralsList.filter((r) => r.status === 'pending_verification')
      : referralsList;
  const openTicketsCount = supportTickets.filter((t) => t.status !== 'resolved').length;
  const displayedWalletTxs =
    walletFilter === 'pending_verification'
      ? walletTxs.filter((t) => t.status === 'pending_verification')
      : walletTxs;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ResilientImage
              src={ASSETS.appLogo}
              alt="Legend's eSports Logo"
              className="w-12 h-12 rounded-xl object-cover border border-green-200 shrink-0"
            />
            <div>
              <h2 className="font-display text-3xl font-bold text-slate-900 flex items-center gap-2.5">
                <Shield className="w-6 h-6 text-green-700 shrink-0" />
                Legend&apos;s eSports · Super Admin Dashboard
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Owner console for tournaments, rooms, approvals, kill results, winner verification, UPI deposits &amp; withdrawals, AdMob, sponsors, alerts, and support.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-slate-200 rounded-xl w-fit">
          {(
            [
              ['tournaments', 'Tournaments & Rooms', PlusCircle],
              ['players', 'Registrations', Users],
              ['accounts', `Accounts (${privateUsersList.length})`, UserCheck],
              ['results', `Results & Proof (${pendingVerificationsCount})`, Trophy],
              ['wallet', `Deposits & Wallet (${pendingWalletCount})`, Wallet],
              ['referrals', `Referrals (${pendingReferralsCount})`, Gift],
              ['rewards', 'Rewards & Compliance', Settings2],
              ['sponsors', `Sponsors & Alerts (${notifications.length})`, Megaphone],
              ['support', `Support (${openTicketsCount})`, LifeBuoy],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setAdminTab(key);
                setAdminMsg(null);
              }}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                adminTab === key
                  ? 'bg-green-500 text-white'
                  : 'text-slate-800 hover:text-slate-900 font-extrabold'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {adminMsg && (
        <div
          className={`p-4 rounded-2xl text-sm border flex items-center gap-2 ${
            adminMsg.type === 'ok'
              ? 'bg-green-50 border-slate-200 text-green-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {adminMsg.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{adminMsg.text}</span>
        </div>
      )}

      {/* TAB 1: Create Free Tournaments & Room ID/Pass */}
      {adminTab === 'tournaments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateTournament}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Create Free / Paid Match
              </h3>
              <button
                type="button"
                onClick={() => seedFreeToPlayArena(user.uid)}
                className="min-h-[36px] px-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-green-600 text-xs font-medium text-green-700 cursor-pointer"
              >
                Seed Matches, Sponsors &amp; Alert
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-500 mb-1">Tournament Title *</label>
                <input
                  type="text"
                  required
                  minLength={VALIDATION_LIMITS.titleMin}
                  maxLength={VALIDATION_LIMITS.titleMax}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Bermuda Saturday Free Squad Cup"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Game</label>
                <select
                  value={game}
                  onChange={(e) => setGame(e.target.value as GameTitle)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                >
                  <option value="Free Fire MAX">Free Fire MAX</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Match Mode</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as MatchMode)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                >
                  <option value="Solo">Solo</option>
                  <option value="Duo">Duo</option>
                  <option value="Squad">Squad</option>
                  <option value="CS Headshot">CS Headshot</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Map</label>
                <select
                  value={map}
                  onChange={(e) => setMap(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                >
                  {GAME_MAPS[game].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Match Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Sponsor Name (Optional)
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.brandNameMax}
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="e.g. HyperPulse Audio"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Max Slots (2–100)</label>
                <input
                  type="number"
                  min={2}
                  max={100}
                  required
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-500 mb-1.5">Match Entry Type *</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEntryType('free');
                      setPerKillInput('0');
                      setWinnerPrizeInput(String(rewardConfig.freeWinnerRewardProposal));
                      setRewardSummary(
                        `Free Winner Reward ${rewardConfig.freeWinnerRewardProposal} Coins + Season Points`
                      );
                    }}
                    className={`min-h-[44px] rounded-xl font-bold text-xs border transition-colors cursor-pointer ${
                      entryType === 'free'
                        ? 'bg-green-500 border-green-500 text-white'
                        : 'bg-white border-slate-200 text-slate-900 hover:border-green-600'
                    }`}
                  >
                    Free Entry Match
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEntryType('paid');
                      setEntryFeeInput(String(rewardConfig.paidEntryProposal));
                      setPerKillInput(String(rewardConfig.paidPerKillProposal));
                      setWinnerPrizeInput('50');
                      setRewardSummary(
                        `Win 50 Coins + ${rewardConfig.paidPerKillProposal} Coins/Kill`
                      );
                    }}
                    className={`min-h-[44px] rounded-xl font-bold text-xs border transition-colors cursor-pointer ${
                      entryType === 'paid'
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : 'bg-white border-slate-200 text-slate-900 hover:border-amber-500'
                    }`}
                  >
                    💵 Paid Match (Coins)
                  </button>
                </div>
                {entryType === 'paid' && rewardConfig.paidSectionLocked && (
                  <p className="mt-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Note: Paid bracket joining is currently locked in Rewards &amp; Compliance. You
                    can publish this match now and unlock joining whenever ready.
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Entry Fee (💵)
                  </label>
                  <input
                    type="number"
                    min={entryType === 'paid' ? 1 : 0}
                    max={10000}
                    disabled={entryType === 'free'}
                    value={entryType === 'free' ? '0' : entryFeeInput}
                    onChange={(e) => setEntryFeeInput(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900 disabled:opacity-50 focus:outline-none focus:border-green-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Per Kill (Coins)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={perKillInput}
                    onChange={(e) => setPerKillInput(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Winner Prize
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={winnerPrizeInput}
                    onChange={(e) => setWinnerPrizeInput(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-500 mb-1">
                  Reward Summary / Sponsor Perk *
                </label>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.rewardMax}
                  value={rewardSummary}
                  onChange={(e) => setRewardSummary(e.target.value)}
                  placeholder="e.g. Win 50 Coins + 10 Coins/Kill"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-500 mb-1">Rules</label>
                <textarea
                  rows={3}
                  maxLength={VALIDATION_LIMITS.rulesMax}
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className={`w-full min-h-[44px] rounded-xl text-white font-extrabold text-sm transition-colors cursor-pointer disabled:opacity-60 ${
                entryType === 'paid'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600'
              }`}
            >
              {creating
                ? entryType === 'paid'
                  ? 'Creating Paid Match...'
                  : 'Creating Free Tournament...'
                : entryType === 'paid'
                ? 'Create Paid Match'
                : 'Create Free Tournament'}
            </button>
          </form>

          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleSaveRoom}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <KeyRound className="w-5 h-5 text-green-700" />
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Room ID &amp; Password
                </h3>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Select Tournament</label>
                <select
                  value={roomTournamentId}
                  onChange={(e) => setRoomTournamentId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                >
                  {tournaments.map((t) => (
                    <option key={t.tournamentId} value={t.tournamentId}>
                      {t.title} ({t.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Room ID</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value)}
                    placeholder="e.g. 8842910"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Password</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={roomPassword}
                    onChange={(e) => setRoomPassword(e.target.value)}
                    placeholder="e.g. LEGEND2026"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Server Region</label>
                <input
                  type="text"
                  maxLength={40}
                  value={serverRegion}
                  onChange={(e) => setServerRegion(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={roomReleased}
                  onChange={(e) => setRoomReleased(e.target.checked)}
                  className="w-4 h-4 accent-[#EF233C]"
                />
                Release room credentials to approved players immediately
              </label>

              <button
                type="submit"
                disabled={savingRoom || !roomTournamentId}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingRoom ? 'Saving Room Info...' : 'Save Room Credentials'}
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-xl font-bold text-slate-900">
                Manage Tournaments (Status · Edit · Delete)
              </h3>
              {tournaments.length === 0 ? (
                <p className="text-xs text-slate-500">No tournaments created yet.</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {tournaments.map((t) => (
                    <div
                      key={t.tournamentId}
                      className="p-3 rounded-xl bg-white border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                isPaidTournament(t)
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-green-100 text-green-700 border border-green-200'
                              }`}
                            >
                              {isPaidTournament(t) ? `PAID · 💵 ${t.entryFee ?? 10}` : 'FREE'}
                            </span>
                            <p className="text-xs font-semibold text-slate-900 truncate">{t.title}</p>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {t.game} · {t.joinedCount}/{t.maxSlots} · {formatScheduleDate(t.scheduledAt)}
                          </p>
                        </div>
                        <select
                          aria-label={`Status for ${t.title}`}
                          value={t.status}
                          onChange={(e) =>
                            updateTournamentStatus(
                              t.tournamentId,
                              e.target.value as TournamentStatus
                            )
                          }
                          className="min-h-[34px] px-2 rounded-lg bg-slate-50 border border-green-200 text-xs text-slate-900 shrink-0"
                        >
                          <option value="upcoming">Upcoming</option>
                          <option value="live">Live</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingTourn({ ...t })}
                          className="min-h-[32px] px-2.5 rounded-lg bg-slate-50 border border-green-200 hover:border-green-600 text-[11px] font-semibold text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3 text-green-700" />
                          Edit
                        </button>
                        {confirmDeleteId === t.tournamentId ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteTournament(t)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-50 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-800 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(t.tournamentId)}
                            className="min-h-[32px] px-2.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {editingTourn && (
              <form
                onSubmit={handleSaveEditedTournament}
                className="bg-white border border-green-200 rounded-2xl p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-1.5">
                    <Pencil className="w-4 h-4 text-green-700" />
                    Edit Tournament
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEditingTourn(null)}
                    aria-label="Cancel edit"
                    className="w-8 h-8 rounded-lg bg-slate-50 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Title</label>
                  <input
                    type="text"
                    required
                    minLength={VALIDATION_LIMITS.titleMin}
                    maxLength={VALIDATION_LIMITS.titleMax}
                    value={editingTourn.title}
                    onChange={(e) => setEditingTourn({ ...editingTourn, title: e.target.value })}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTourn({ ...editingTourn, entryType: 'free', entryFee: 0 })
                    }
                    className={`min-h-[38px] rounded-lg font-bold text-xs border transition-colors cursor-pointer ${
                      !isPaidTournament(editingTourn)
                        ? 'bg-green-500 border-green-500 text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    Free Entry
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTourn({
                        ...editingTourn,
                        entryType: 'paid',
                        entryFee: editingTourn.entryFee && editingTourn.entryFee > 0 ? editingTourn.entryFee : 10,
                      })
                    }
                    className={`min-h-[38px] rounded-lg font-bold text-xs border transition-colors cursor-pointer ${
                      isPaidTournament(editingTourn)
                        ? 'bg-amber-600 border-amber-600 text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    💵 Paid Match
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Entry Fee</label>
                    <input
                      type="number"
                      min={isPaidTournament(editingTourn) ? 1 : 0}
                      max={10000}
                      disabled={!isPaidTournament(editingTourn)}
                      value={isPaidTournament(editingTourn) ? editingTourn.entryFee ?? 10 : 0}
                      onChange={(e) =>
                        setEditingTourn({
                          ...editingTourn,
                          entryFee: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900 disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Per Kill</label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={editingTourn.perKillReward ?? 0}
                      onChange={(e) =>
                        setEditingTourn({
                          ...editingTourn,
                          perKillReward: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-1">Winner Prize</label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={editingTourn.winnerPrize ?? 10}
                      onChange={(e) =>
                        setEditingTourn({
                          ...editingTourn,
                          winnerPrize: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Map</label>
                    <input
                      type="text"
                      required
                      value={editingTourn.map}
                      onChange={(e) => setEditingTourn({ ...editingTourn, map: e.target.value })}
                      className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Max Slots</label>
                    <input
                      type="number"
                      min={Math.max(2, editingTourn.joinedCount)}
                      max={100}
                      required
                      value={editingTourn.maxSlots}
                      onChange={(e) =>
                        setEditingTourn({ ...editingTourn, maxSlots: Number(e.target.value) || 2 })
                      }
                      className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Reward Summary</label>
                  <input
                    type="text"
                    required
                    maxLength={VALIDATION_LIMITS.rewardMax}
                    value={editingTourn.rewardSummary}
                    onChange={(e) =>
                      setEditingTourn({ ...editingTourn, rewardSummary: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Rules</label>
                  <textarea
                    rows={2}
                    maxLength={VALIDATION_LIMITS.rulesMax}
                    value={editingTourn.rules}
                    onChange={(e) => setEditingTourn({ ...editingTourn, rules: e.target.value })}
                    className="w-full p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingEditTourn}
                  className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingEditTourn ? 'Saving Changes...' : 'Save Tournament Changes'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Approve Players */}
      {adminTab === 'players' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Approve Player Registrations
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Only approved players can view the private Room ID and Password.
              </p>
            </div>
            <select
              value={regTournamentId}
              onChange={(e) => setRegTournamentId(e.target.value)}
              className="min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900"
            >
              {tournaments.map((t) => (
                <option key={t.tournamentId} value={t.tournamentId}>
                  {t.title} ({t.joinedCount}/{t.maxSlots})
                </option>
              ))}
            </select>
          </div>

          {loadingRegs ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading registrations...</p>
          ) : registrations.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No player registrations yet for this tournament.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-3">Player IGN &amp; Roster</th>
                    <th className="py-2.5 px-3">Game UID</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {registrations.map((reg) => (
                    <tr key={reg.userId}>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-900">{reg.playerIgn}</div>
                        {(reg.teamName || reg.teammates.length > 0) && (
                          <div className="text-xs text-slate-500">
                            {reg.teamName ? `${reg.teamName}: ` : ''}
                            {reg.teammates.join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-800">
                        {reg.gameUid}
                      </td>
                      <td className="py-3 px-3 text-xs font-semibold">
                        {reg.status === 'approved' ? (
                          <span className="text-green-700">Approved · Slot #{reg.slotNumber}</span>
                        ) : reg.status === 'rejected' ? (
                          <span className="text-rose-600">Rejected</span>
                        ) : (
                          <span className="text-amber-700">Pending</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right space-x-2 whitespace-nowrap">
                        {reg.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleReviewReg(reg, 'approved')}
                            className="min-h-[36px] px-3 rounded-lg bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-xs cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {reg.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => handleReviewReg(reg, 'rejected')}
                            className="min-h-[36px] px-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-xs hover:bg-rose-100 cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2B: Manage Player Accounts (Suspend / Restore) */}
      {adminTab === 'accounts' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-green-700" />
                Manage Player Accounts
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                View verified player profiles, wallet balances, and suspend or restore accounts. Suspended players are blocked by Firestore security rules.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {privateUsersList.length} registered players
            </span>
          </div>

          {privateUsersList.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No player profiles saved yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-3">Player IGN &amp; Email</th>
                    <th className="py-2.5 px-3">Game UID</th>
                    <th className="py-2.5 px-3">Wallet</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {privateUsersList.map((u) => {
                    const isSuspended = u.accountStatus === 'suspended';
                    const walletBal = walletsMap[u.uid]?.balance ?? 0;
                    const busy = updatingAccountUid === u.uid;
                    return (
                      <tr key={u.uid}>
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-slate-900 text-sm">{u.ign}</div>
                          <div className="text-slate-500 font-mono">{u.email}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-800">
                          {u.freeFireUid || '—'}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-amber-700">
                          ₹{walletBal}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              isSuspended ? 'text-rose-600' : 'text-green-700'
                            }`}
                          >
                            {isSuspended ? (
                              <>
                                <Ban className="w-3.5 h-3.5" />
                                Suspended
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Active
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          {isSuspended ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleAccountStatus(u.uid, u.ign, 'active')}
                              className="min-h-[34px] px-3 rounded-lg bg-emerald-50 border border-green-200 text-green-700 font-semibold cursor-pointer hover:bg-emerald-100 disabled:opacity-50"
                            >
                              Restore Account
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy || u.uid === user.uid}
                              onClick={() => handleToggleAccountStatus(u.uid, u.ign, 'suspended')}
                              className="min-h-[34px] px-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold cursor-pointer hover:bg-rose-100 disabled:opacity-40"
                            >
                              {u.uid === user.uid ? 'Owner' : 'Suspend'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Publish Results & Winner Verification Queue */}
      {adminTab === 'results' && (
        <div className="space-y-6">
          <form
            onSubmit={handlePublishResults}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Publish Official Match Results &amp; Kill Tracking
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Record placement, kills, verified winner badge, and proposed award for approved players.
                </p>
              </div>
              <select
                value={resTournamentId}
                onChange={(e) => setResTournamentId(e.target.value)}
                className="min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900"
              >
                {tournaments.map((t) => (
                  <option key={t.tournamentId} value={t.tournamentId}>
                    {t.title} ({t.status})
                  </option>
                ))}
              </select>
            </div>

            {resultRows.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No approved players found in this tournament. Approve players first before publishing results.
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 pr-3">Player</th>
                        <th className="py-2.5 px-3">Rank (#)</th>
                        <th className="py-2.5 px-3">Kills</th>
                        <th className="py-2.5 px-3">Auto Pts</th>
                        <th className="py-2.5 px-3">Verified Winner</th>
                        <th className="py-2.5 pl-3">Award / Label</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {resultRows.map((row, idx) => {
                        const autoPts = getPlacementPoints(row.placement) + row.kills * 2;
                        return (
                          <tr key={row.userId}>
                            <td className="py-3 pr-3">
                              <div className="font-semibold text-slate-900">{row.playerIgn}</div>
                              {row.teamName && (
                                <div className="text-xs text-slate-500">{row.teamName}</div>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={row.placement}
                                onChange={(e) => {
                                  const val = Number(e.target.value) || 1;
                                  setResultRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx
                                        ? { ...r, placement: val, verifiedWinner: val === 1 }
                                        : r
                                    )
                                  );
                                }}
                                className="w-20 min-h-[40px] px-2.5 rounded-lg bg-white border border-slate-200 font-mono text-sm text-slate-900"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={row.kills}
                                onChange={(e) => {
                                  const val = Math.max(0, Number(e.target.value) || 0);
                                  setResultRows((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, kills: val } : r))
                                  );
                                }}
                                className="w-20 min-h-[40px] px-2.5 rounded-lg bg-white border border-slate-200 font-mono text-sm text-slate-900"
                              />
                            </td>
                            <td className="py-3 px-3 font-mono font-bold text-green-700 tabular-nums">
                              {autoPts} pts
                            </td>
                            <td className="py-3 px-3">
                              <label className="inline-flex items-center gap-2 text-xs text-slate-800 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={row.verifiedWinner}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setResultRows((prev) =>
                                      prev.map((r, i) =>
                                        i === idx ? { ...r, verifiedWinner: checked } : r
                                      )
                                    );
                                  }}
                                  className="w-4 h-4 accent-[#EF233C]"
                                />
                                Verified
                              </label>
                            </td>
                            <td className="py-3 pl-3">
                              <input
                                type="text"
                                maxLength={VALIDATION_LIMITS.sponsorAwardMax}
                                value={row.sponsorAward}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setResultRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, sponsorAward: val } : r
                                    )
                                  );
                                }}
                                placeholder="e.g. Winner 10 Coins"
                                className="w-48 min-h-[40px] px-2.5 rounded-lg bg-white border border-slate-200 text-xs text-amber-700"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={publishingResults}
                    className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {publishingResults
                      ? 'Publishing Results...'
                      : 'Publish Results & Update Ranking'}
                  </button>
                </div>
              </>
            )}
          </form>

          {/* Result Verification & Screenshot Review */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-green-700" />
                <div>
                  <h3 className="font-display text-2xl font-bold text-slate-900">
                    Result Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Inspect uploaded screenshots, enter verified kills, placement, and winner, then approve to update the leaderboard automatically.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {(
                  [
                    ['pending_review', 'Pending'],
                    ['verified', 'Approved'],
                    ['rejected', 'Rejected'],
                    ['all', 'All'],
                  ] as const
                ).map(([key, label]) => {
                  const count =
                    key === 'all'
                      ? verifications.length
                      : verifications.filter((v) => v.status === key).length;
                  const active = verificationFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setVerificationFilter(key)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-green-600 border-green-600 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-green-400'
                      }`}
                    >
                      {label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const filteredVers =
                verificationFilter === 'all'
                  ? verifications
                  : verifications.filter((v) => v.status === verificationFilter);

              if (filteredVers.length === 0) {
                return (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    No {verificationFilter === 'all' ? '' : verificationFilter.replace('_', ' ')}{' '}
                    result screenshot submissions yet.
                  </p>
                );
              }

              return (
                <div className="space-y-4">
                  {filteredVers.map((ver) => {
                    const edit = getVerificationEdit(ver);
                    const isBusy = processingVerId === ver.verificationId;
                    const statusLabel =
                      ver.status === 'verified'
                        ? 'Approved'
                        : ver.status === 'rejected'
                        ? 'Rejected'
                        : 'Pending';
                    const statusBadgeClass =
                      ver.status === 'verified'
                        ? 'bg-green-100 text-green-800 border-green-200'
                        : ver.status === 'rejected'
                        ? 'bg-rose-100 text-rose-700 border-rose-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200';
                    const previewPoints =
                      getPlacementPoints(Number(edit.placement) || 0) +
                      Math.max(0, Number(edit.kills) || 0) * 2;

                    return (
                      <div
                        key={ver.verificationId}
                        className="p-4 rounded-2xl bg-white border border-slate-200 space-y-4"
                      >
                        <div className="flex flex-col md:flex-row gap-4">
                          {/* Uploaded Screenshot Thumbnail */}
                          {ver.screenshotDataUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewShot({
                                  src: ver.screenshotDataUrl as string,
                                  title: `${ver.playerIgn} — ${ver.tournamentTitle}`,
                                  subtitle: `Player Claim (Unverified): Rank #${ver.placement} · ${ver.kills} Kills`,
                                })
                              }
                              className="w-full md:w-52 h-36 rounded-xl overflow-hidden border-2 border-slate-200 hover:border-green-500 bg-slate-900 shrink-0 relative cursor-pointer transition-colors"
                            >
                              <img
                                src={ver.screenshotDataUrl}
                                alt={`Result screenshot by ${ver.playerIgn}`}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/75 text-white text-[10px] font-bold inline-flex items-center gap-1">
                                <Eye className="w-3 h-3" />
                                Zoom
                              </span>
                            </button>
                          ) : (
                            <div className="w-full md:w-52 h-36 rounded-xl border border-dashed border-slate-300 bg-slate-50 shrink-0 flex flex-col items-center justify-center gap-1 text-slate-400 text-xs">
                              <Camera className="w-6 h-6" />
                              <span>No image attached</span>
                            </div>
                          )}

                          {/* Submission Info & Admin Verification Fields */}
                          <div className="flex-1 min-w-0 space-y-3">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="font-bold text-slate-900 text-base">
                                    {ver.playerIgn} — {ver.tournamentTitle}
                                  </h4>
                                  <span
                                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${statusBadgeClass}`}
                                  >
                                    {statusLabel}
                                  </span>
                                  {ver.leaderboardUpdated && (
                                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-green-50 text-green-700 border border-green-200">
                                      Leaderboard Updated
                                    </span>
                                  )}
                                  {ver.isWinner && ver.status === 'verified' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                                      <Trophy className="w-3 h-3" />
                                      Winner
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-amber-800 font-medium mt-1">
                                  Unverified Player Claim: Rank #{ver.placement} · {ver.kills} Kills · Proposed {ver.proposedRewardAmount} Coins
                                </p>
                                <p className="text-xs text-slate-500 break-all mt-0.5">
                                  Proof Note: {ver.proofReference}
                                </p>
                              </div>
                            </div>

                            {/* Admin Verified Inputs */}
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                              <label className="block space-y-1">
                                <span className="text-[11px] font-bold text-slate-700">
                                  Verified Placement (#1–100)
                                </span>
                                <input
                                  type="number"
                                  min={1}
                                  max={100}
                                  value={edit.placement}
                                  onChange={(e) => {
                                    const nextP = e.target.value;
                                    updateVerificationEdit(ver, {
                                      placement: nextP,
                                      isWinner: Number(nextP) === 1,
                                    });
                                  }}
                                  className="w-full min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 font-mono font-bold"
                                />
                              </label>
                              <label className="block space-y-1">
                                <span className="text-[11px] font-bold text-slate-700">
                                  Verified Kills (0–100)
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={edit.kills}
                                  onChange={(e) =>
                                    updateVerificationEdit(ver, { kills: e.target.value })
                                  }
                                  className="w-full min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 font-mono font-bold"
                                />
                              </label>
                              <label className="flex items-center gap-2 min-h-[38px] px-2.5 rounded-lg bg-white border border-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={edit.isWinner}
                                  onChange={(e) =>
                                    updateVerificationEdit(ver, { isWinner: e.target.checked })
                                  }
                                  className="w-4 h-4 accent-green-600"
                                />
                                <span className="text-xs font-bold text-slate-800">
                                  Winner ({previewPoints} pts)
                                </span>
                              </label>
                            </div>

                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                              <input
                                type="text"
                                maxLength={VALIDATION_LIMITS.adminNoteMax}
                                value={verificationNotes[ver.verificationId] ?? ver.adminNote ?? ''}
                                onChange={(e) =>
                                  setVerificationNotes((prev) => ({
                                    ...prev,
                                    [ver.verificationId]: e.target.value,
                                  }))
                                }
                                placeholder="Optional admin note (shown to player)..."
                                className="flex-1 min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                              />
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReviewVerification(ver, 'verified', false)}
                                className="min-h-[40px] px-4 rounded-lg bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold text-xs cursor-pointer whitespace-nowrap disabled:opacity-60"
                              >
                                {isBusy ? 'Saving...' : 'Approve & Update Leaderboard'}
                              </button>
                              {ver.proposedRewardAmount > 0 && ver.status !== 'verified' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleReviewVerification(ver, 'verified', true)}
                                  className="min-h-[40px] px-3.5 rounded-lg bg-green-50 border border-green-300 text-green-800 hover:bg-green-100 font-bold text-xs cursor-pointer whitespace-nowrap disabled:opacity-60"
                                >
                                  Approve &amp; Credit {ver.proposedRewardAmount} Coins
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReviewVerification(ver, 'rejected', false)}
                                className="min-h-[40px] px-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs hover:bg-rose-100 cursor-pointer whitespace-nowrap disabled:opacity-60"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Full Screenshot Zoom Modal */}
          {previewShot && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
              role="dialog"
              aria-modal="true"
              onClick={() => setPreviewShot(null)}
            >
              <div
                className="w-full max-w-4xl bg-white rounded-2xl overflow-hidden border border-slate-200"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{previewShot.title}</p>
                    {previewShot.subtitle && (
                      <p className="text-xs text-slate-500 truncate">{previewShot.subtitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewShot(null)}
                    className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    aria-label="Close screenshot preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-slate-950 p-2">
                  <img
                    src={previewShot.src}
                    alt={previewShot.title}
                    className="w-full max-h-[80svh] object-contain mx-auto"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Wallet, Official Deposit UPI ID & Payout Verification */}
      {adminTab === 'wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6 h-fit">
            {/* Official Deposit UPI ID Config */}
            <form
              onSubmit={handleSaveMerchantUpi}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <Wallet className="w-5 h-5 text-green-700" />
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Official Deposit UPI ID
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Players will see this UPI ID with PhonePe, Google Pay, and UPI App links on the Add Money screen before submitting their UTR.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.upiIdMax}
                  value={merchantUpiInput}
                  onChange={(e) => setMerchantUpiInput(e.target.value)}
                  placeholder="e.g. legendsesports@okaxis"
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-sm text-amber-700 focus:outline-none focus:border-green-500"
                />
                <button
                  type="submit"
                  disabled={savingMerchantUpi}
                  className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-xs cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {savingMerchantUpi ? 'Saving...' : 'Save Deposit UPI'}
                </button>
              </div>

              {merchantQrUrl && (
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center gap-4">
                  <img
                    src={merchantQrUrl}
                    alt={`Official UPI QR for ${merchantUpiInput.trim()}`}
                    className="w-24 h-24 rounded-lg border border-green-200 bg-white p-1 shrink-0"
                  />
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-xs font-bold text-slate-900">Official Deposit QR</p>
                    <p className="text-[11px] font-mono text-amber-700 truncate">
                      {merchantUpiInput.trim()}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const a = document.createElement('a');
                        a.href = merchantQrUrl;
                        a.download = 'legends-esports-deposit-qr.png';
                        a.click();
                      }}
                      className="min-h-[34px] px-3 rounded-lg bg-white border border-green-200 hover:border-green-600 text-[11px] font-bold text-green-700 inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download QR
                    </button>
                  </div>
                </div>
              )}
            </form>

            {/* Direct Reward Credit */}
            <form
              onSubmit={handleDirectWalletCredit}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <span role="img" aria-hidden="true" className="text-xl leading-none select-none">💵</span>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  Credit Winner / Reward
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Atomically credit verified tournament rewards (such as the ₹{rewardConfig.freeWinnerRewardProposal} free match winner reward) directly into a player&apos;s wallet.
              </p>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Select Player</label>
                <select
                  value={creditTargetUid}
                  onChange={(e) => setCreditTargetUid(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                >
                  {playersList.map((p) => (
                    <option key={p.uid} value={p.uid}>
                      {p.ign} ({p.preferredGame})
                    </option>
                  ))}
                  <option value="__custom__">Enter Custom Player UID...</option>
                </select>
              </div>

              {creditTargetUid === '__custom__' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Player UID *</label>
                    <input
                      type="text"
                      required
                      value={creditCustomUid}
                      onChange={(e) => setCreditCustomUid(e.target.value)}
                      placeholder="Firebase UID"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 mb-1">Player IGN *</label>
                    <input
                      type="text"
                      required
                      value={creditCustomIgn}
                      onChange={(e) => setCreditCustomIgn(e.target.value)}
                      placeholder="In-game name"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    Reward Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    required
                    value={creditAmount}
                    onChange={(e) => setCreditAmount(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-sm text-amber-700"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Reference Label *</label>
                  <input
                    type="text"
                    required
                    minLength={VALIDATION_LIMITS.txRefMin}
                    maxLength={VALIDATION_LIMITS.txRefMax}
                    value={creditRef}
                    onChange={(e) => setCreditRef(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Ledger Note (Optional)</label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.txNoteMax}
                  value={creditNote}
                  onChange={(e) => setCreditNote(e.target.value)}
                  placeholder="e.g. Verified Rank #1 Winner"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={creditingWallet}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {creditingWallet ? 'Crediting Wallet...' : 'Credit Player Wallet'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  UPI Deposit &amp; Withdrawal Verification Queue
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  No fake payment confirmations — verify real UTR / UPI payouts before approving.
                </p>
              </div>
              <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit">
                <button
                  type="button"
                  onClick={() => setWalletFilter('pending_verification')}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    walletFilter === 'pending_verification'
                      ? 'bg-green-500 text-white'
                      : 'text-slate-800 hover:text-slate-900 font-extrabold'
                  }`}
                >
                  Pending ({pendingWalletCount})
                </button>
                <button
                  type="button"
                  onClick={() => setWalletFilter('all')}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    walletFilter === 'all'
                      ? 'bg-green-500 text-white'
                      : 'text-slate-800 hover:text-slate-900 font-extrabold'
                  }`}
                >
                  All ({walletTxs.length})
                </button>
              </div>
            </div>

            {displayedWalletTxs.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No wallet transactions in this view.
              </p>
            ) : (
              <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
                {displayedWalletTxs.map((tx) => {
                  const isPending = tx.status === 'pending_verification';
                  const isDebit = tx.type === 'withdrawal_request';
                  return (
                    <div
                      key={tx.txId}
                      className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="text-green-700 font-semibold capitalize">
                              {tx.type.replace('_', ' ')}
                            </span>
                            {tx.paymentMode === 'demo' && (
                              <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                DEMO
                              </span>
                            )}
                            {tx.gatewayVerified && (
                              <span className="text-[10px] font-semibold text-green-700 bg-green-50 border border-slate-200 px-1.5 py-0.5 rounded">
                                Verified
                              </span>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-900 font-medium">{tx.userIgn}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatTimestamp(tx.createdAt)}</span>
                          </div>
                          <p className="text-xs font-mono text-slate-800 mt-1 break-all">
                            {isDebit ? 'Recipient UPI:' : 'Order / Ref:'}{' '}
                            <span className="text-slate-900">{tx.referenceCode}</span>
                          </p>
                          {tx.idempotencyKey && (
                            <p className="text-[11px] font-mono text-slate-500 break-all">
                              Duplicate Lock: {tx.idempotencyKey}
                            </p>
                          )}
                          {tx.note && (
                            <p className="text-xs text-slate-500 mt-0.5">Note: {tx.note}</p>
                          )}
                          {tx.adminNote && (
                            <p className="text-xs text-sky-700 mt-0.5">
                              Admin Note: {tx.adminNote}
                            </p>
                          )}
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                          <p
                            className={`font-mono text-lg font-bold tabular-nums ${
                              isDebit ? 'text-slate-800' : 'text-amber-700'
                            }`}
                          >
                            {isDebit ? '-' : '+'}₹{tx.amount}
                          </p>
                          <span
                            className={`text-xs font-semibold capitalize ${
                              tx.status === 'approved'
                                ? 'text-green-700'
                                : tx.status === 'rejected'
                                ? 'text-rose-600'
                                : 'text-amber-700'
                            }`}
                          >
                            {tx.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      {isPending && (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                          <input
                            type="text"
                            maxLength={VALIDATION_LIMITS.txNoteMax}
                            value={txNotes[tx.txId] ?? ''}
                            onChange={(e) =>
                              setTxNotes((prev) => ({
                                ...prev,
                                [tx.txId]: e.target.value,
                              }))
                            }
                            placeholder="Verification note / payout UTR..."
                            className="flex-1 min-h-[38px] px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleReviewWalletTx(tx, 'approved')}
                            className="min-h-[38px] px-3.5 rounded-lg bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-xs cursor-pointer whitespace-nowrap"
                          >
                            Verify &amp; Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewWalletTx(tx, 'rejected')}
                            className="min-h-[38px] px-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-xs hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4b: Referral Verification Queue (10 Coins Per Added Player) */}
      {adminTab === 'referrals' && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Gift className="w-5 h-5 text-green-700" />
                Referral Verification Queue
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Approving a referral atomically credits{' '}
                <strong className="text-green-700">
                  <span role="img" aria-hidden="true">💵</span> {REFERRAL_REWARD_COINS} coins
                </strong>{' '}
                to the inviter&apos;s wallet and creates an approved ledger entry.
              </p>
            </div>
            <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit">
              <button
                type="button"
                onClick={() => setReferralFilter('pending_verification')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  referralFilter === 'pending_verification'
                    ? 'bg-green-500 text-white'
                    : 'text-slate-800 hover:text-slate-900'
                }`}
              >
                Pending ({pendingReferralsCount})
              </button>
              <button
                type="button"
                onClick={() => setReferralFilter('all')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  referralFilter === 'all'
                    ? 'bg-green-500 text-white'
                    : 'text-slate-800 hover:text-slate-900'
                }`}
              >
                All ({referralsList.length})
              </button>
            </div>
          </div>

          {displayedReferrals.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No referral claims in this view.
            </p>
          ) : (
            <div className="space-y-3">
              {displayedReferrals.map((r) => {
                const isPending = r.status === 'pending_verification';
                const busy = reviewingRefId === r.referralId;
                return (
                  <div
                    key={r.referralId}
                    className="p-4 rounded-xl bg-white border border-slate-200 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-slate-900">
                          {r.referredIgn}{' '}
                          <span className="font-normal text-slate-500">joined via</span>{' '}
                          <span className="text-green-700">{r.referrerIgn}</span>
                        </p>
                        <p className="text-xs text-slate-500 font-mono">
                          Code: {r.referrerCode} · Submitted {formatTimestamp(r.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-extrabold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                          <span role="img" aria-hidden="true" className="mr-1">💵</span>+{r.rewardAmount}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                            r.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : r.status === 'rejected'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {isPending ? 'Pending' : r.status}
                        </span>
                      </div>
                    </div>

                    {r.adminNote && !isPending && (
                      <p className="text-xs text-slate-500 italic">Admin note: {r.adminNote}</p>
                    )}

                    {isPending && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          maxLength={VALIDATION_LIMITS.txNoteMax}
                          value={referralNotes[r.referralId] || ''}
                          onChange={(e) =>
                            setReferralNotes((prev) => ({
                              ...prev,
                              [r.referralId]: e.target.value,
                            }))
                          }
                          placeholder="Optional note (e.g. Verified real player)"
                          className="flex-1 min-h-[38px] px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-green-500"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewReferral(r, 'approved')}
                          className="min-h-[38px] px-3.5 rounded-lg bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-bold text-xs cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          {busy ? 'Saving...' : `Approve & Credit +${REFERRAL_REWARD_COINS}`}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReviewReferral(r, 'rejected')}
                          className="min-h-[38px] px-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold text-xs hover:bg-rose-100 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: Proposed Reward Config, Legal Lock & AdMob */}
      {adminTab === 'rewards' && (
        <form
          onSubmit={handleSaveRewardConfig}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6"
        >
          <div className="border-b border-slate-200 pb-4">
            <h3 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-amber-700" />
              Proposed Reward Structure, Legal Lock &amp; AdMob Config
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Configure proposed reward numbers displayed across Legend&apos;s eSports, keep paid matches legally locked, and manage Android AdMob unit IDs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Free Winner Proposal (Coins / ₹)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                required
                value={freeRewardInput}
                onChange={(e) => setFreeRewardInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-sm text-amber-700"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Paid Entry Proposal (₹)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                required
                value={paidEntryInput}
                onChange={(e) => setPaidEntryInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-sm text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Paid Per-Kill Proposal (₹)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                required
                value={paidPerKillInput}
                onChange={(e) => setPaidPerKillInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-sm text-slate-800"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Paid Winner Bonus Proposal (₹)
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                required
                value={paidBonusInput}
                onChange={(e) => setPaidBonusInput(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-sm text-slate-800"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={paidLockedInput}
                onChange={(e) => setPaidLockedInput(e.target.checked)}
                className="w-4 h-4 accent-green-600"
              />
              Lock Paid Tournament Joining (Uncheck to turn ON Paid Matches for all players)
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={realMoneyEnabledInput}
                onChange={(e) => setRealMoneyEnabledInput(e.target.checked)}
                className="w-4 h-4 accent-green-600"
              />
              Enable Live Real-Money UPI Deposits (Leave unchecked for safe Demo Mode)
            </label>

            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Legal &amp; Compliance Lock Notice *
              </label>
              <textarea
                rows={2}
                required
                minLength={VALIDATION_LIMITS.legalReasonMin}
                maxLength={VALIDATION_LIMITS.legalReasonMax}
                value={legalReasonInput}
                onChange={(e) => setLegalReasonInput(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-200">
            <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={adMobEnabledInput}
                onChange={(e) => setAdMobEnabledInput(e.target.checked)}
                className="w-4 h-4 accent-[#EF233C]"
              />
              Display Android AdMob Banner &amp; Interstitial Placeholders
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1">AdMob Banner Unit ID</label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.adUnitMax}
                  value={adMobBannerInput}
                  onChange={(e) => setAdMobBannerInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  AdMob Interstitial Unit ID
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.adUnitMax}
                  value={adMobInterstitialInput}
                  onChange={(e) => setAdMobInterstitialInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                YouTube Live Stream Link
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste your <span className="font-mono">https://</span> YouTube Live or channel URL (e.g.{' '}
                <span className="font-mono">https://www.youtube.com/live/...</span>). Players see it immediately when tapping <strong>YouTube Live</strong>.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-500 mb-1">
                  YouTube Live URL (HTTPS)
                </label>
                <input
                  type="url"
                  maxLength={VALIDATION_LIMITS.youtubeUrlMax}
                  value={youtubeLiveUrlInput}
                  onChange={(e) => setYoutubeLiveUrlInput(e.target.value)}
                  placeholder="https://www.youtube.com/live/..."
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Live Badge Label
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.youtubeLabelMax}
                  value={youtubeLiveLabelInput}
                  onChange={(e) => setYoutubeLiveLabelInput(e.target.value)}
                  placeholder="LIVE STREAM"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingConfig}
              className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingConfig ? 'Saving Config...' : 'Save Reward & AdMob Config'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 6: Sponsorships, Ads & Broadcast Notifications */}
      {adminTab === 'sponsors' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateSponsor}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
            >
              <h3 className="font-display text-2xl font-bold text-slate-900 border-b border-slate-200 pb-3">
                Add Sponsor or Advertisement
              </h3>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Brand / Sponsor Name *</label>
                <input
                  type="text"
                  required
                  minLength={VALIDATION_LIMITS.brandNameMin}
                  maxLength={VALIDATION_LIMITS.brandNameMax}
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="e.g. HyperPulse Gaming"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Ad Tagline *</label>
                <textarea
                  rows={2}
                  required
                  minLength={VALIDATION_LIMITS.taglineMin}
                  maxLength={VALIDATION_LIMITS.taglineMax}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Short promotional copy for players..."
                  className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Sponsor Tier</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value as SponsorTier)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                  >
                    <option value="Title Sponsor">Title Sponsor</option>
                    <option value="Official Partner">Official Partner</option>
                    <option value="Community Ad">Community Ad</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Placement</label>
                  <select
                    value={placement}
                    onChange={(e) => setPlacement(e.target.value as SponsorPlacement)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                  >
                    <option value="arena_banner">Play Banner</option>
                    <option value="schedule_spotlight">Matches Spotlight</option>
                    <option value="leaderboard_partner">Ranking Partner</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Game Focus</label>
                  <select
                    value={gameFocus}
                    onChange={(e) => setGameFocus(e.target.value as SponsorGameFocus)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                  >
                    <option value="All Games">All Games</option>
                    <option value="Free Fire MAX">Free Fire MAX</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Button Label *</label>
                  <input
                    type="text"
                    required
                    minLength={VALIDATION_LIMITS.ctaLabelMin}
                    maxLength={VALIDATION_LIMITS.ctaLabelMax}
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Giveaway / Gear Perk (Optional)
                </label>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.rewardMax}
                  value={rewardPerk}
                  onChange={(e) => setRewardPerk(e.target.value)}
                  placeholder="e.g. Gaming Headset Giveaway for Finals MVP"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Destination URL (https://) *
                </label>
                <input
                  type="url"
                  required
                  maxLength={VALIDATION_LIMITS.urlMax}
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://partner-site.example.com"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-mono text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={creatingSponsor}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {creatingSponsor ? 'Publishing Sponsor...' : 'Publish Sponsor / Ad'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-2xl font-bold text-slate-900 border-b border-slate-200 pb-3">
                Active Sponsorships &amp; Ads
              </h3>

              {sponsors.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No sponsors or advertisements configured yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {sponsors.map((s) => (
                    <div
                      key={s.sponsorId}
                      className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span
                            className={
                              s.isActive ? 'text-green-700 font-semibold' : 'text-slate-500'
                            }
                          >
                            {s.isActive ? 'Active' : 'Paused'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{s.tier}</span>
                          <span aria-hidden="true">·</span>
                          <span>{s.placement.replace('_', ' ')}</span>
                        </div>
                        <h4 className="font-display text-lg font-bold text-slate-900">
                          {s.brandName}
                        </h4>
                        <p className="text-xs text-slate-500 truncate">{s.tagline}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSponsorshipActive(s.sponsorId, !s.isActive)}
                          className="min-h-[36px] px-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-green-600 text-xs font-semibold text-slate-900 cursor-pointer"
                        >
                          {s.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSponsorship(s.sponsorId)}
                          aria-label={`Delete ${s.brandName}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Broadcast Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleBroadcastNotification}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
            >
              <h3 className="font-display text-2xl font-bold text-slate-900 border-b border-slate-200 pb-3 flex items-center gap-2">
                <Bell className="w-5 h-5 text-green-700" />
                Broadcast Player Notification
              </h3>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Alert Title *</label>
                <input
                  type="text"
                  required
                  minLength={VALIDATION_LIMITS.notifTitleMin}
                  maxLength={VALIDATION_LIMITS.notifTitleMax}
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="e.g. Bermuda Squad Room IDs Released"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Category</label>
                  <select
                    value={notifCategory}
                    onChange={(e) => setNotifCategory(e.target.value as NotificationCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                  >
                    <option value="Tournament">Tournament</option>
                    <option value="Room Alert">Room Alert</option>
                    <option value="Results">Results</option>
                    <option value="Policy & Legal">Policy &amp; Legal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Audience</label>
                  <select
                    value={notifAudience}
                    onChange={(e) => setNotifAudience(e.target.value as NotificationAudience)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900"
                  >
                    <option value="all">All Players</option>
                    <option value="Free Fire MAX">Free Fire MAX</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Message *</label>
                <textarea
                  rows={3}
                  required
                  minLength={VALIDATION_LIMITS.notifMsgMin}
                  maxLength={VALIDATION_LIMITS.notifMsgMax}
                  value={notifMessage}
                  onChange={(e) => setNotifMessage(e.target.value)}
                  placeholder="Announcement copy..."
                  className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={sendingNotif}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm cursor-pointer disabled:opacity-60"
              >
                {sendingNotif ? 'Broadcasting...' : 'Send Notification'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-2xl font-bold text-slate-900 border-b border-slate-200 pb-3">
                Published Notifications
              </h3>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No broadcast alerts published yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {notifications.map((n) => (
                    <div
                      key={n.notificationId}
                      className="p-4 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs text-green-700 font-medium">
                          {n.category} · {n.audience} · {formatTimestamp(n.createdAt)}
                        </p>
                        <p className="font-semibold text-slate-900 text-sm">{n.title}</p>
                        <p className="text-xs text-slate-500">{n.message}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteNotification(n.notificationId)}
                        aria-label={`Delete ${n.title}`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: Support Tickets */}
      {adminTab === 'support' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="font-display text-2xl font-bold text-slate-900">
              Player Support Tickets
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Respond to room issues, kill disputes, and IGN or sponsorship inquiries.
            </p>
          </div>

          {supportTickets.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No player support tickets open right now.
            </p>
          ) : (
            <div className="space-y-4">
              {supportTickets.map((ticket) => (
                <div
                  key={ticket.ticketId}
                  className="p-5 rounded-xl bg-white border border-slate-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-green-700 font-semibold">
                      {ticket.userIgn} ({ticket.userEmail}) · {ticket.category} ·{' '}
                      {formatTimestamp(ticket.createdAt)}
                    </span>
                    <span
                      className={`font-semibold capitalize ${
                        ticket.status === 'resolved'
                          ? 'text-green-700'
                          : ticket.status === 'in_review'
                          ? 'text-sky-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h4 className="font-semibold text-slate-900">{ticket.subject}</h4>
                  <p className="text-xs text-slate-800 leading-relaxed">{ticket.message}</p>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      maxLength={VALIDATION_LIMITS.adminReplyMax}
                      value={ticketReplies[ticket.ticketId] ?? ticket.adminReply ?? ''}
                      onChange={(e) =>
                        setTicketReplies((prev) => ({
                          ...prev,
                          [ticket.ticketId]: e.target.value,
                        }))
                      }
                      placeholder="Write Super Admin reply..."
                      className="flex-1 min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateTicket(ticket, 'in_review')}
                      className="min-h-[40px] px-3.5 rounded-lg bg-slate-50 border border-green-200 hover:border-green-600 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      Mark In Review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateTicket(ticket, 'resolved')}
                      className="min-h-[40px] px-3.5 rounded-lg bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-xs cursor-pointer whitespace-nowrap"
                    >
                      Save &amp; Resolve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

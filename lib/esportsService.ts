import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AccountStatus,
  AppRewardConfig,
  DEFAULT_REWARD_CONFIG,
  GameTitle,
  MatchEntryType,
  MatchMode,
  MatchResult,
  NotificationAudience,
  NotificationCategory,
  NotificationItem,
  PaymentMode,
  PlayerWallet,
  PublicProfile,
  REFERRAL_REWARD_COINS,
  ReferralCodeDoc,
  ReferralRecord,
  Registration,
  RoomCredentials,
  SponsorGameFocus,
  SponsorPlacement,
  SponsorTier,
  Sponsorship,
  SupportCategory,
  SupportStatus,
  SupportTicket,
  Tournament,
  TournamentStatus,
  UserPrivateProfile,
  VALIDATION_LIMITS,
  VerificationStatus,
  WalletTransaction,
  WalletTxStatus,
  WinnerVerification,
  generateReferralCode,
  getPlacementPoints,
  getVerificationId,
  isValidHttpsUrl,
  isValidUpiId,
  sanitizeString,
} from '../types/esports';

function makeSafeRefKey(prefix: string, raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 96);
  return `${prefix}_${cleaned}`;
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

// --- Subscriptions & Reads ---

export function subscribeRewardConfig(
  onData: (config: AppRewardConfig) => void
): () => void {
  return onSnapshot(
    doc(db, 'app_config', 'rewards'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as AppRewardConfig);
      } else {
        onData(DEFAULT_REWARD_CONFIG);
      }
    },
    (err) => handleFirestoreError(err, OperationType.GET, 'app_config/rewards')
  );
}

export function subscribeTournaments(
  onData: (tournaments: Tournament[]) => void
): () => void {
  const q = query(
    collection(db, 'tournaments'),
    where('status', 'in', ['upcoming', 'live', 'completed', 'cancelled'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Tournament);
      list.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'tournaments')
  );
}

export function subscribeSponsorships(
  onData: (sponsors: Sponsorship[]) => void
): () => void {
  const q = query(
    collection(db, 'sponsorships'),
    where('tier', 'in', ['Title Sponsor', 'Official Partner', 'Community Ad'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Sponsorship);
      list.sort((a, b) => b.sponsorId.localeCompare(a.sponsorId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'sponsorships')
  );
}

export function subscribeNotifications(
  onData: (notifications: NotificationItem[]) => void
): () => void {
  const q = query(
    collection(db, 'notifications'),
    where('audience', 'in', ['all', 'Free Fire MAX'])
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as NotificationItem);
      list.sort((a, b) => b.notificationId.localeCompare(a.notificationId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export function subscribeLeaderboard(
  onData: (profiles: PublicProfile[]) => void
): () => void {
  const q = query(
    collection(db, 'public_profiles'),
    where('totalPoints', '>=', 0),
    orderBy('totalPoints', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as PublicProfile));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'public_profiles')
  );
}

export function subscribeUserWinnerVerifications(
  userId: string,
  onData: (items: WinnerVerification[]) => void
): () => void {
  const q = query(
    collection(db, 'winner_verifications'),
    where('userId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as WinnerVerification);
      list.sort((a, b) => b.verificationId.localeCompare(a.verificationId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'winner_verifications')
  );
}

export function subscribeAllWinnerVerificationsAdmin(
  onData: (items: WinnerVerification[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'winner_verifications'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as WinnerVerification);
      list.sort((a, b) => b.verificationId.localeCompare(a.verificationId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'winner_verifications')
  );
}

export function subscribeUserSupportTickets(
  userId: string,
  onData: (tickets: SupportTicket[]) => void
): () => void {
  const q = query(
    collection(db, 'support_tickets'),
    where('userId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as SupportTicket);
      list.sort((a, b) => b.ticketId.localeCompare(a.ticketId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'support_tickets')
  );
}

export function subscribeAllSupportTicketsAdmin(
  onData: (tickets: SupportTicket[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'support_tickets'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as SupportTicket);
      list.sort((a, b) => b.ticketId.localeCompare(a.ticketId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'support_tickets')
  );
}

export async function fetchUserRegistrations(
  userId: string,
  tournamentIds: string[]
): Promise<Record<string, Registration>> {
  const map: Record<string, Registration> = {};
  await Promise.all(
    tournamentIds.map(async (tId) => {
      const path = `tournaments/${tId}/registrations/${userId}`;
      try {
        const snap = await getDoc(doc(db, 'tournaments', tId, 'registrations', userId));
        if (snap.exists()) {
          map[tId] = snap.data() as Registration;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      }
    })
  );
  return map;
}

export async function fetchPlayerMatchHistory(
  userId: string,
  tournamentIds: string[]
): Promise<Record<string, MatchResult>> {
  const map: Record<string, MatchResult> = {};
  await Promise.all(
    tournamentIds.map(async (tId) => {
      const path = `tournaments/${tId}/results/${userId}`;
      try {
        const snap = await getDoc(doc(db, 'tournaments', tId, 'results', userId));
        if (snap.exists()) {
          map[tId] = snap.data() as MatchResult;
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      }
    })
  );
  return map;
}

export async function fetchTournamentRegistrationsAdmin(
  tournamentId: string
): Promise<Registration[]> {
  const path = `tournaments/${tournamentId}/registrations`;
  try {
    const snap = await getDocs(collection(db, 'tournaments', tournamentId, 'registrations'));
    const list = snap.docs.map((d) => d.data() as Registration);
    list.sort((a, b) => a.slotNumber - b.slotNumber || a.playerIgn.localeCompare(b.playerIgn));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchTournamentResults(
  tournamentId: string
): Promise<MatchResult[]> {
  const path = `tournaments/${tournamentId}/results`;
  try {
    const q = query(
      collection(db, 'tournaments', tournamentId, 'results'),
      where('placement', '>=', 1),
      orderBy('placement', 'asc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MatchResult);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchRoomCredentials(
  tournamentId: string
): Promise<RoomCredentials | null> {
  const path = `tournaments/${tournamentId}/roomCredentials/info`;
  try {
    const snap = await getDoc(doc(db, 'tournaments', tournamentId, 'roomCredentials', 'info'));
    return snap.exists() ? (snap.data() as RoomCredentials) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchTournamentJoinedPlayers(
  tournamentId: string
): Promise<Registration[]> {
  const path = `tournaments/${tournamentId}/registrations`;
  try {
    const q = query(
      collection(db, 'tournaments', tournamentId, 'registrations'),
      where('status', 'in', ['pending', 'approved']),
      limit(100)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => d.data() as Registration);
    rows.sort((a, b) => {
      if (a.status === 'approved' && b.status !== 'approved') return -1;
      if (a.status !== 'approved' && b.status === 'approved') return 1;
      if (a.slotNumber && b.slotNumber) return a.slotNumber - b.slotNumber;
      return a.playerIgn.localeCompare(b.playerIgn);
    });
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserVerificationForTournament(
  tournamentId: string,
  userId: string
): Promise<WinnerVerification | null> {
  const verificationId = getVerificationId(tournamentId, userId);
  const path = `winner_verifications/${verificationId}`;
  try {
    const snap = await getDoc(doc(db, 'winner_verifications', verificationId));
    return snap.exists() ? (snap.data() as WinnerVerification) : null;
  } catch {
    return null;
  }
}

// --- Player Actions (Strictly Free-to-Play; Paid & Real-Money Locked) ---

export interface JoinTournamentInput {
  tournament: Tournament;
  userId: string;
  playerIgn: string;
  gameUid: string;
  teamName?: string;
  teammates?: string[];
}

export async function joinTournament(input: JoinTournamentInput): Promise<void> {
  const { tournament, userId } = input;
  const cleanIgn = sanitizeString(input.playerIgn, VALIDATION_LIMITS.ignMax);
  const cleanGameUid = sanitizeString(input.gameUid, VALIDATION_LIMITS.gameUidMax);
  const cleanTeam = sanitizeString(input.teamName || '', VALIDATION_LIMITS.squadNameMax);
  const cleanTeammates = (input.teammates || [])
    .map((m) => sanitizeString(m, VALIDATION_LIMITS.squadNameMax))
    .filter(Boolean)
    .slice(0, VALIDATION_LIMITS.teammatesMax);

  if (cleanIgn.length < VALIDATION_LIMITS.ignMin) {
    throw new Error('In-Game Name must be at least 2 characters.');
  }
  if (cleanGameUid.length < VALIDATION_LIMITS.gameUidMin) {
    throw new Error('Game UID / Character ID must be at least 4 characters.');
  }

  const tournRef = doc(db, 'tournaments', tournament.tournamentId);
  const regRef = doc(db, 'tournaments', tournament.tournamentId, 'registrations', userId);

  try {
    await runTransaction(db, async (tx) => {
      const tournSnap = await tx.get(tournRef);
      if (!tournSnap.exists()) {
        throw new Error('Tournament no longer exists.');
      }
      const freshTourn = tournSnap.data() as Tournament;
      if (
        (freshTourn.entryType && freshTourn.entryType !== 'free') ||
        Number(freshTourn.entryFee || 0) > 0
      ) {
        throw new Error('Paid tournaments require secure server-side payment processing.');
      }

      if (freshTourn.status !== 'upcoming') {
        throw new Error('Registration is closed for this tournament.');
      }
      if (freshTourn.joinedCount >= freshTourn.maxSlots) {
        throw new Error('All slots are full for this tournament.');
      }

      const existingReg = await tx.get(regRef);
      if (existingReg.exists()) {
        throw new Error('You have already registered for this tournament.');
      }

      tx.update(tournRef, {
        joinedCount: freshTourn.joinedCount + 1,
        updatedAt: serverTimestamp(),
      });

      const regPayload: Record<string, unknown> = {
        registrationId: userId,
        tournamentId: freshTourn.tournamentId,
        tournamentTitle: sanitizeString(freshTourn.title, VALIDATION_LIMITS.titleMax),
        game: freshTourn.game,
        mode: freshTourn.mode,
        userId,
        playerIgn: cleanIgn,
        gameUid: cleanGameUid,
        teammates: cleanTeammates,
        status: 'approved',
        slotNumber: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanTeam) regPayload.teamName = cleanTeam;

      tx.set(regRef, regPayload);
    });
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `tournaments/${tournament.tournamentId}/registrations/${userId}`
    );
  }
}

export async function submitWinnerVerification(input: {
  tournament: Tournament;
  userId: string;
  playerIgn: string;
  placement: number;
  kills: number;
  proofReference: string;
  proposedRewardAmount: number;
  screenshotDataUrl?: string;
  screenshotMime?: 'image/jpeg' | 'image/png';
  screenshotFileName?: string;
}): Promise<string> {
  const verificationId = getVerificationId(input.tournament.tournamentId, input.userId);
  const cleanIgn = sanitizeString(input.playerIgn, VALIDATION_LIMITS.ignMax);
  const cleanProof = sanitizeString(input.proofReference, VALIDATION_LIMITS.proofRefMax);

  if (cleanIgn.length < VALIDATION_LIMITS.ignMin) {
    throw new Error('In-Game Name must be at least 2 characters.');
  }
  if (cleanProof.length < VALIDATION_LIMITS.proofRefMin) {
    throw new Error('Please upload a result screenshot or provide a match proof ID (min 4 characters).');
  }
  if (input.screenshotDataUrl) {
    if (
      input.screenshotDataUrl.length > 450000 ||
      !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(input.screenshotDataUrl)
    ) {
      throw new Error('Invalid screenshot format. Please upload a JPG, JPEG, or PNG image.');
    }
  }

  const verRef = doc(db, 'winner_verifications', verificationId);
  const regRef = doc(db, 'tournaments', input.tournament.tournamentId, 'registrations', input.userId);

  // Check duplicate submission and registration status before write (also enforced in firestore.rules)
  const [existingSnap, regSnap] = await Promise.all([getDoc(verRef), getDoc(regRef)]);
  if (!regSnap.exists()) {
    throw new Error('You can only submit a result screenshot for matches you have registered in.');
  }
  if (existingSnap.exists()) {
    throw new Error('You have already submitted a result for this match. Duplicate submissions are not allowed.');
  }

  const payload: Record<string, unknown> = {
    verificationId,
    tournamentId: input.tournament.tournamentId,
    tournamentTitle: sanitizeString(input.tournament.title, VALIDATION_LIMITS.titleMax),
    game: input.tournament.game,
    userId: input.userId,
    playerIgn: cleanIgn,
    placement: Math.min(100, Math.max(1, Math.round(input.placement))),
    kills: Math.min(100, Math.max(0, Math.round(input.kills))),
    proofReference: cleanProof,
    proposedRewardAmount: Math.max(0, Math.min(10000, input.proposedRewardAmount)),
    status: 'pending_review',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.screenshotDataUrl && input.screenshotMime) {
    payload.screenshotDataUrl = input.screenshotDataUrl;
    payload.screenshotMime = input.screenshotMime;
    if (input.screenshotFileName) {
      payload.screenshotFileName = sanitizeString(input.screenshotFileName, 120);
    }
  }

  try {
    await setDoc(verRef, payload);
    return verificationId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `winner_verifications/${verificationId}`
    );
  }
}

export async function submitSupportTicket(input: {
  userId: string;
  userIgn: string;
  userEmail: string;
  category: SupportCategory;
  subject: string;
  message: string;
}): Promise<string> {
  const ticketId = makeId('tkt');
  const cleanIgn = sanitizeString(input.userIgn, VALIDATION_LIMITS.ignMax);
  const cleanEmail = sanitizeString(input.userEmail, 200);
  const cleanSubject = sanitizeString(input.subject, VALIDATION_LIMITS.subjectMax);
  const cleanMessage = sanitizeString(input.message, VALIDATION_LIMITS.ticketMsgMax);

  if (cleanSubject.length < VALIDATION_LIMITS.subjectMin) {
    throw new Error('Ticket subject must be at least 3 characters.');
  }
  if (cleanMessage.length < VALIDATION_LIMITS.ticketMsgMin) {
    throw new Error('Please describe your issue in at least 8 characters.');
  }

  const payload = {
    ticketId,
    userId: input.userId,
    userIgn: cleanIgn.length >= 2 ? cleanIgn : 'Player',
    userEmail: cleanEmail,
    category: input.category,
    subject: cleanSubject,
    message: cleanMessage,
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'support_tickets', ticketId), payload);
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `support_tickets/${ticketId}`);
  }
}

// --- Super Admin Actions ---

export async function saveRewardConfig(input: {
  freeWinnerRewardProposal: number;
  paidEntryProposal: number;
  paidPerKillProposal: number;
  paidWinnerBonusProposal: number;
  paidSectionLocked: boolean;
  realMoneyEnabled?: boolean;
  legalLockReason: string;
  adMobEnabled: boolean;
  adMobBannerUnitId: string;
  adMobInterstitialUnitId: string;
  merchantUpiId?: string;
  apkDownloadUrl?: string;
  apkVersion?: string;
  youtubeLiveUrl?: string;
  youtubeLiveLabel?: string;
  adminUid: string;
}): Promise<void> {
  const cleanReason = sanitizeString(input.legalLockReason, VALIDATION_LIMITS.legalReasonMax);
  if (cleanReason.length < VALIDATION_LIMITS.legalReasonMin) {
    throw new Error('Legal lock notice must be at least 4 characters.');
  }

  const cleanBannerId = sanitizeString(input.adMobBannerUnitId, VALIDATION_LIMITS.adUnitMax);
  const cleanInterstitialId = sanitizeString(
    input.adMobInterstitialUnitId,
    VALIDATION_LIMITS.adUnitMax
  );
  const cleanMerchantUpi = sanitizeString(input.merchantUpiId || '', VALIDATION_LIMITS.upiIdMax);
  if (cleanMerchantUpi && !isValidUpiId(cleanMerchantUpi)) {
    throw new Error('Official Deposit UPI ID must be in valid format (e.g. name@okaxis or mobile@ybl).');
  }
  const cleanApkUrl = sanitizeString(input.apkDownloadUrl || '', VALIDATION_LIMITS.apkUrlMax);
  if (cleanApkUrl && !isValidHttpsUrl(cleanApkUrl)) {
    throw new Error('APK Download URL must start with https://');
  }
  const cleanApkVersion = sanitizeString(input.apkVersion || '', VALIDATION_LIMITS.apkVersionMax);
  const cleanYoutubeUrl = sanitizeString(input.youtubeLiveUrl || '', VALIDATION_LIMITS.youtubeUrlMax);
  if (cleanYoutubeUrl && !isValidHttpsUrl(cleanYoutubeUrl)) {
    throw new Error('YouTube Live URL must start with https://');
  }
  const cleanYoutubeLabel = sanitizeString(
    input.youtubeLiveLabel || '',
    VALIDATION_LIMITS.youtubeLabelMax
  );

  const payload: Record<string, unknown> = {
    configId: 'rewards',
    freeWinnerRewardProposal: Math.max(0, Math.min(10000, Number(input.freeWinnerRewardProposal))),
    paidEntryProposal: Math.max(0, Math.min(10000, Number(input.paidEntryProposal))),
    paidPerKillProposal: Math.max(0, Math.min(10000, Number(input.paidPerKillProposal))),
    paidWinnerBonusProposal: Math.max(0, Math.min(10000, Number(input.paidWinnerBonusProposal))),
    paidSectionLocked: Boolean(input.paidSectionLocked),
    realMoneyEnabled: Boolean(input.realMoneyEnabled ?? false),
    legalLockReason: cleanReason,
    adMobEnabled: Boolean(input.adMobEnabled),
    updatedBy: input.adminUid,
    updatedAt: serverTimestamp(),
  };
  if (cleanBannerId) payload.adMobBannerUnitId = cleanBannerId;
  if (cleanInterstitialId) payload.adMobInterstitialUnitId = cleanInterstitialId;
  if (cleanMerchantUpi) payload.merchantUpiId = cleanMerchantUpi;
  if (cleanApkUrl) payload.apkDownloadUrl = cleanApkUrl;
  if (cleanApkVersion) payload.apkVersion = cleanApkVersion;
  if (cleanYoutubeUrl) payload.youtubeLiveUrl = cleanYoutubeUrl;
  if (cleanYoutubeLabel) payload.youtubeLiveLabel = cleanYoutubeLabel;

  try {
    await setDoc(doc(db, 'app_config', 'rewards'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'app_config/rewards');
  }
}

export async function updateMerchantUpiIdAdmin(input: {
  currentConfig: AppRewardConfig;
  merchantUpiId: string;
  adminUid: string;
}): Promise<void> {
  const cleanUpi = sanitizeString(input.merchantUpiId, VALIDATION_LIMITS.upiIdMax);
  if (!cleanUpi || !isValidUpiId(cleanUpi)) {
    throw new Error('Enter a valid Official Deposit UPI ID (e.g. legends@okaxis or 98xxxxxx@ybl).');
  }
  await saveRewardConfig({
    freeWinnerRewardProposal: input.currentConfig.freeWinnerRewardProposal,
    paidEntryProposal: input.currentConfig.paidEntryProposal,
    paidPerKillProposal: input.currentConfig.paidPerKillProposal,
    paidWinnerBonusProposal: input.currentConfig.paidWinnerBonusProposal,
    paidSectionLocked: input.currentConfig.paidSectionLocked,
    realMoneyEnabled: Boolean(input.currentConfig.realMoneyEnabled ?? false),
    legalLockReason: input.currentConfig.legalLockReason,
    adMobEnabled: input.currentConfig.adMobEnabled,
    adMobBannerUnitId: input.currentConfig.adMobBannerUnitId || '',
    adMobInterstitialUnitId: input.currentConfig.adMobInterstitialUnitId || '',
    merchantUpiId: cleanUpi,
    apkDownloadUrl: input.currentConfig.apkDownloadUrl || '',
    apkVersion: input.currentConfig.apkVersion || '',
    youtubeLiveUrl: input.currentConfig.youtubeLiveUrl || '',
    youtubeLiveLabel: input.currentConfig.youtubeLiveLabel || '',
    adminUid: input.adminUid,
  });
}

export async function publishNotification(input: {
  title: string;
  message: string;
  category: NotificationCategory;
  audience: NotificationAudience;
  adminUid: string;
}): Promise<string> {
  const notificationId = makeId('ntf');
  const cleanTitle = sanitizeString(input.title, VALIDATION_LIMITS.notifTitleMax);
  const cleanMessage = sanitizeString(input.message, VALIDATION_LIMITS.notifMsgMax);

  if (cleanTitle.length < VALIDATION_LIMITS.notifTitleMin) {
    throw new Error('Notification title must be at least 3 characters.');
  }
  if (cleanMessage.length < VALIDATION_LIMITS.notifMsgMin) {
    throw new Error('Notification message must be at least 4 characters.');
  }

  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      title: cleanTitle,
      message: cleanMessage,
      category: input.category,
      audience: input.audience,
      createdBy: input.adminUid,
      createdAt: serverTimestamp(),
    });
    return notificationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notificationId}`);
  }
}

export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${notificationId}`);
  }
}

export async function reviewWinnerVerification(input: {
  verification: WinnerVerification;
  status: VerificationStatus;
  adminNote: string;
  adminUid: string;
  verifiedPlacement?: number;
  verifiedKills?: number;
  isWinner?: boolean;
}): Promise<{ leaderboardUpdated: boolean; totalPoints: number }> {
  const cleanNote = sanitizeString(input.adminNote, VALIDATION_LIMITS.adminNoteMax);
  const verRef = doc(db, 'winner_verifications', input.verification.verificationId);
  const resultRef = doc(
    db,
    'tournaments',
    input.verification.tournamentId,
    'results',
    input.verification.userId
  );
  const pubRef = doc(db, 'public_profiles', input.verification.userId);

  const safePlacement = Math.min(
    100,
    Math.max(1, Math.round(input.verifiedPlacement ?? input.verification.placement))
  );
  const safeKills = Math.min(
    100,
    Math.max(0, Math.round(input.verifiedKills ?? input.verification.kills))
  );
  const safeIsWinner = Boolean(input.isWinner ?? safePlacement === 1);
  const placementPoints = getPlacementPoints(safePlacement);
  const killPoints = safeKills * 2;
  const totalPoints = placementPoints + killPoints;

  try {
    return await runTransaction(db, async (tx) => {
      const verSnap = await tx.get(verRef);
      if (!verSnap.exists()) {
        throw new Error('Verification submission no longer exists.');
      }
      const freshVer = verSnap.data() as WinnerVerification;

      if (input.status === 'rejected') {
        const rejectPayload: Record<string, unknown> = {
          status: 'rejected',
          updatedAt: serverTimestamp(),
        };
        if (cleanNote) rejectPayload.adminNote = cleanNote;
        tx.update(verRef, rejectPayload);
        return { leaderboardUpdated: false, totalPoints: 0 };
      }

      if (input.status === 'verified') {
        const [resultSnap, pubSnap] = await Promise.all([
          tx.get(resultRef),
          tx.get(pubRef),
        ]);

        const alreadyUpdatedForThisVer = Boolean(freshVer.leaderboardUpdated);
        const existingResult = resultSnap.exists()
          ? (resultSnap.data() as MatchResult)
          : null;

        const resultPayload: Record<string, unknown> = {
          resultId: input.verification.userId,
          tournamentId: input.verification.tournamentId,
          tournamentTitle: sanitizeString(
            input.verification.tournamentTitle,
            VALIDATION_LIMITS.titleMax
          ),
          game: input.verification.game,
          userId: input.verification.userId,
          playerIgn: sanitizeString(
            input.verification.playerIgn,
            VALIDATION_LIMITS.ignMax
          ),
          placement: safePlacement,
          kills: safeKills,
          placementPoints,
          killPoints,
          totalPoints,
          verifiedWinner: safeIsWinner,
          publishedBy: input.adminUid,
          createdAt: existingResult ? existingResult.createdAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (existingResult?.teamName) {
          resultPayload.teamName = existingResult.teamName;
        }
        if (existingResult?.sponsorAward) {
          resultPayload.sponsorAward = existingResult.sponsorAward;
        }
        tx.set(resultRef, resultPayload);

        let leaderboardUpdatedNow = false;
        if (pubSnap.exists()) {
          const prev = pubSnap.data() as PublicProfile;
          if (!existingResult && !alreadyUpdatedForThisVer) {
            tx.update(pubRef, {
              matchesPlayed: Math.min(100000, prev.matchesPlayed + 1),
              wins: Math.min(100000, prev.wins + (safeIsWinner ? 1 : 0)),
              totalKills: Math.min(1000000, prev.totalKills + safeKills),
              totalPoints: Math.min(10000000, prev.totalPoints + totalPoints),
              updatedAt: serverTimestamp(),
            });
            leaderboardUpdatedNow = true;
          } else if (existingResult) {
            // Adjust deltas cleanly if a result already existed (e.g., admin re-verifies kills/placement)
            const prevWin = existingResult.verifiedWinner || existingResult.placement === 1 ? 1 : 0;
            const nextWin = safeIsWinner ? 1 : 0;
            const nextKills = Math.max(0, prev.totalKills - existingResult.kills + safeKills);
            const nextPoints = Math.max(0, prev.totalPoints - existingResult.totalPoints + totalPoints);
            const nextWins = Math.max(0, prev.wins - prevWin + nextWin);
            if (
              nextKills !== prev.totalKills ||
              nextPoints !== prev.totalPoints ||
              nextWins !== prev.wins
            ) {
              tx.update(pubRef, {
                wins: Math.min(100000, nextWins),
                totalKills: Math.min(1000000, nextKills),
                totalPoints: Math.min(10000000, nextPoints),
                updatedAt: serverTimestamp(),
              });
              leaderboardUpdatedNow = true;
            }
          }
        }

        const verUpdate: Record<string, unknown> = {
          status: 'verified',
          verifiedPlacement: safePlacement,
          verifiedKills: safeKills,
          isWinner: safeIsWinner,
          leaderboardUpdated: alreadyUpdatedForThisVer || leaderboardUpdatedNow || Boolean(existingResult),
          updatedAt: serverTimestamp(),
        };
        if (cleanNote) verUpdate.adminNote = cleanNote;
        tx.update(verRef, verUpdate);

        return {
          leaderboardUpdated: leaderboardUpdatedNow || alreadyUpdatedForThisVer,
          totalPoints,
        };
      }

      const fallbackUpdate: Record<string, unknown> = {
        status: input.status,
        updatedAt: serverTimestamp(),
      };
      if (cleanNote) fallbackUpdate.adminNote = cleanNote;
      tx.update(verRef, fallbackUpdate);
      return { leaderboardUpdated: false, totalPoints: 0 };
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `winner_verifications/${input.verification.verificationId}`
    );
  }
}

export async function updateSupportTicketAdmin(input: {
  ticketId: string;
  status: SupportStatus;
  adminReply: string;
}): Promise<void> {
  const cleanReply = sanitizeString(input.adminReply, VALIDATION_LIMITS.adminReplyMax);
  const payload: Record<string, unknown> = {
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  if (cleanReply) payload.adminReply = cleanReply;

  try {
    await updateDoc(doc(db, 'support_tickets', input.ticketId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `support_tickets/${input.ticketId}`);
  }
}

export interface CreateTournamentInput {
  title: string;
  game: GameTitle;
  mode: MatchMode;
  map: string;
  entryType?: MatchEntryType;
  entryFee?: number;
  perKillReward?: number;
  winnerPrize?: number;
  sponsorName: string;
  rewardSummary: string;
  maxSlots: number;
  scheduledAt: string;
  rules: string;
  adminUid: string;
}

function clampCoinAmount(value: number | undefined, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(10000, Math.max(0, Math.round(num)));
}

export async function createTournament(input: CreateTournamentInput): Promise<string> {
  const tournamentId = makeId('trn');
  const cleanTitle = sanitizeString(input.title, VALIDATION_LIMITS.titleMax);
  const cleanMap = sanitizeString(input.map, VALIDATION_LIMITS.mapMax);
  const cleanSponsor = sanitizeString(input.sponsorName, VALIDATION_LIMITS.brandNameMax);
  const entryType: MatchEntryType = input.entryType === 'paid' ? 'paid' : 'free';
  const entryFee = entryType === 'paid' ? Math.max(1, clampCoinAmount(input.entryFee, 10)) : 0;
  const perKillReward = clampCoinAmount(input.perKillReward, 0);
  const winnerPrize = clampCoinAmount(input.winnerPrize, 10);
  const defaultRewardText =
    entryType === 'paid'
      ? `Win ${winnerPrize} Coins${perKillReward > 0 ? ` + ${perKillReward} Coins/Kill` : ''}`
      : `Proposed Free Winner Reward ${winnerPrize} Coins + Season Points`;
  const cleanReward =
    sanitizeString(input.rewardSummary, VALIDATION_LIMITS.rewardMax) || defaultRewardText;
  const cleanRules = sanitizeString(input.rules, VALIDATION_LIMITS.rulesMax);

  if (cleanTitle.length < VALIDATION_LIMITS.titleMin) {
    throw new Error('Tournament title must be at least 3 characters.');
  }

  const payload: Record<string, unknown> = {
    tournamentId,
    title: cleanTitle,
    game: input.game,
    mode: input.mode,
    map: cleanMap,
    entryType,
    entryFee,
    perKillReward,
    winnerPrize,
    rewardSummary: cleanReward,
    maxSlots: Math.min(100, Math.max(2, Math.round(input.maxSlots))),
    joinedCount: 0,
    scheduledAt: input.scheduledAt,
    status: 'upcoming',
    rules: cleanRules || 'Fair play only. No emulators, teaming, or third-party tools.',
    roomReleased: false,
    createdBy: input.adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanSponsor) payload.sponsorName = cleanSponsor;

  try {
    await setDoc(doc(db, 'tournaments', tournamentId), payload);
    return tournamentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tournaments/${tournamentId}`);
  }
}

export interface CreateSponsorshipInput {
  brandName: string;
  tagline: string;
  tier: SponsorTier;
  placement: SponsorPlacement;
  gameFocus: SponsorGameFocus;
  rewardPerk: string;
  ctaLabel: string;
  targetUrl: string;
  adminUid: string;
}

export async function createSponsorship(input: CreateSponsorshipInput): Promise<string> {
  const sponsorId = makeId('spn');
  const cleanBrand = sanitizeString(input.brandName, VALIDATION_LIMITS.brandNameMax);
  const cleanTagline = sanitizeString(input.tagline, VALIDATION_LIMITS.taglineMax);
  const cleanPerk = sanitizeString(input.rewardPerk, VALIDATION_LIMITS.rewardMax);
  const cleanCta = sanitizeString(input.ctaLabel, VALIDATION_LIMITS.ctaLabelMax);
  const cleanUrl = sanitizeString(input.targetUrl, VALIDATION_LIMITS.urlMax);

  if (cleanBrand.length < VALIDATION_LIMITS.brandNameMin) {
    throw new Error('Brand name must be at least 2 characters.');
  }
  if (cleanTagline.length < VALIDATION_LIMITS.taglineMin) {
    throw new Error('Sponsor tagline must be at least 4 characters.');
  }
  if (cleanCta.length < VALIDATION_LIMITS.ctaLabelMin) {
    throw new Error('Button label must be at least 2 characters.');
  }
  if (!isValidHttpsUrl(cleanUrl)) {
    throw new Error('Sponsor URL must be a valid https:// link.');
  }

  const payload: Record<string, unknown> = {
    sponsorId,
    brandName: cleanBrand,
    tagline: cleanTagline,
    tier: input.tier,
    placement: input.placement,
    gameFocus: input.gameFocus,
    ctaLabel: cleanCta,
    targetUrl: cleanUrl,
    isActive: true,
    createdBy: input.adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanPerk) payload.rewardPerk = cleanPerk;

  try {
    await setDoc(doc(db, 'sponsorships', sponsorId), payload);
    return sponsorId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `sponsorships/${sponsorId}`);
  }
}

export async function toggleSponsorshipActive(
  sponsorId: string,
  isActive: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'sponsorships', sponsorId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `sponsorships/${sponsorId}`);
  }
}

export async function deleteSponsorship(sponsorId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'sponsorships', sponsorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sponsorships/${sponsorId}`);
  }
}

export async function seedFreeToPlayArena(adminUid: string): Promise<void> {
  const now = Date.now();
  const sampleTournaments: Omit<CreateTournamentInput, 'adminUid'>[] = [
    {
      title: 'Bermuda Apex Free Squad Cup',
      game: 'Free Fire MAX',
      mode: 'Squad',
      map: 'Bermuda',
      entryType: 'free',
      entryFee: 0,
      perKillReward: 0,
      winnerPrize: 10,
      sponsorName: 'HyperPulse Mobile Audio',
      rewardSummary: 'Free Winner Reward 10 Coins + Sponsor Earbuds',
      maxSlots: 48,
      scheduledAt: new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 16),
      rules: 'Free-to-play mobile tournament. Level 30+ accounts required. Room credentials unlock 15 minutes before drop.',
    },
    {
      title: 'Kalahari Community Scrims Series',
      game: 'Free Fire MAX',
      mode: 'Squad',
      map: 'Kalahari',
      entryType: 'free',
      entryFee: 0,
      perKillReward: 0,
      winnerPrize: 10,
      sponsorName: 'VoltGrip Controllers',
      rewardSummary: 'Free Winner Reward 10 Coins + Season Ranking Points',
      maxSlots: 48,
      scheduledAt: new Date(now + 6 * 3600 * 1000).toISOString().slice(0, 16),
      rules: 'Standard Free Fire MAX points matrix. Mobile phones only, no emulators. Fair play strictly enforced.',
    },
    {
      title: 'Purgatory Rush Solo Showcase',
      game: 'Free Fire MAX',
      mode: 'Solo',
      map: 'Purgatory',
      entryType: 'free',
      entryFee: 0,
      perKillReward: 0,
      winnerPrize: 10,
      sponsorName: '',
      rewardSummary: 'Free Winner Reward 10 Coins + Top 3 Spotlight',
      maxSlots: 48,
      scheduledAt: new Date(now + 14 * 3600 * 1000).toISOString().slice(0, 16),
      rules: 'Solo survival format. Teaming results in immediate disqualification.',
    },
    {
      title: 'Alpine Night Ops Duo Cup',
      game: 'Free Fire MAX',
      mode: 'Duo',
      map: 'Alpine',
      entryType: 'free',
      entryFee: 0,
      perKillReward: 0,
      winnerPrize: 10,
      sponsorName: 'AeroFiber Esports',
      rewardSummary: 'Free Winner Reward 10 Coins + Official Partner Jersey',
      maxSlots: 48,
      scheduledAt: new Date(now + 24 * 3600 * 1000).toISOString().slice(0, 16),
      rules: 'Duo fast-drop format. Both players must join the custom room at least 10 minutes before match start.',
    },
    {
      title: 'CS 4v4 Headshot Only Arena',
      game: 'Free Fire MAX',
      mode: 'CS Headshot',
      map: 'Bermuda',
      entryType: 'free',
      entryFee: 0,
      perKillReward: 0,
      winnerPrize: 10,
      sponsorName: 'HyperPulse Mobile Audio',
      rewardSummary: 'Free Winner Reward 10 Coins + Headshot MVP Badge',
      maxSlots: 8,
      scheduledAt: new Date(now + 2 * 3600 * 1000).toISOString().slice(0, 16),
      rules: 'Clash Squad 4v4 Headshot Only custom room. No body-spam, no grenades, no emulators, mobile phones only.',
    },
    {
      title: 'Bermuda Paid Solo Clash',
      game: 'Free Fire MAX',
      mode: 'Solo',
      map: 'Bermuda',
      entryType: 'paid',
      entryFee: 10,
      perKillReward: 5,
      winnerPrize: 50,
      sponsorName: '',
      rewardSummary: 'Win 50 Coins + 5 Coins/Kill',
      maxSlots: 48,
      scheduledAt: new Date(now + 5 * 3600 * 1000).toISOString().slice(0, 16),
      rules: 'Paid custom room (entry verified by Admin before approval). Mobile phones only, no emulators or teaming.',
    },
    {
      title: 'CS 4v4 Paid Headshot Clash',
      game: 'Free Fire MAX',
      mode: 'CS Headshot',
      map: 'Bermuda',
      entryType: 'paid',
      entryFee: 10,
      perKillReward: 10,
      winnerPrize: 50,
      sponsorName: '',
      rewardSummary: 'Win 50 Coins + 10 Coins/Kill',
      maxSlots: 8,
      scheduledAt: new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 16),
      rules: 'Paid Clash Squad 4v4 Headshot Only room. Entry verified by Admin before slot approval. No grenades, no emulators.',
    },
  ];

  const sampleSponsors: Omit<CreateSponsorshipInput, 'adminUid'>[] = [
    {
      brandName: 'HyperPulse Mobile Audio',
      tagline: 'Low-latency wireless gaming audio built for competitive Free Fire MAX squads.',
      tier: 'Title Sponsor',
      placement: 'arena_banner',
      gameFocus: 'All Games',
      rewardPerk: 'Championship Earbuds for Verified MVP',
      ctaLabel: 'Explore Gear',
      targetUrl: 'https://example.com/hyperpulse',
    },
    {
      brandName: 'VoltGrip Cooling Triggers',
      tagline: 'Zero-throttle thermal grips and 4-finger mobile triggers for marathon custom rooms.',
      tier: 'Official Partner',
      placement: 'schedule_spotlight',
      gameFocus: 'Free Fire MAX',
      rewardPerk: 'Cooling Kit Giveaway',
      ctaLabel: 'View Partner Offer',
      targetUrl: 'https://example.com/voltgrip',
    },
  ];

  for (const t of sampleTournaments) {
    await createTournament({ ...t, adminUid });
  }
  for (const s of sampleSponsors) {
    await createSponsorship({ ...s, adminUid });
  }
  await publishNotification({
    title: "Welcome to Legend's eSports",
    message:
      'Free Fire MAX free brackets are open. Proposed free winner reward is ₹10 subject to winner verification; paid brackets remain locked pending legal approval.',
    category: 'Tournament',
    audience: 'all',
    adminUid,
  });
}

export async function updateTournamentStatus(
  tournamentId: string,
  status: TournamentStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tournaments', tournamentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tournaments/${tournamentId}`);
  }
}

export async function updateTournamentAdmin(input: {
  tournamentId: string;
  title: string;
  game: GameTitle;
  mode: MatchMode;
  map: string;
  entryType?: MatchEntryType;
  entryFee?: number;
  perKillReward?: number;
  winnerPrize?: number;
  sponsorName: string;
  rewardSummary: string;
  maxSlots: number;
  joinedCount: number;
  scheduledAt: string;
  status: TournamentStatus;
  rules: string;
}): Promise<void> {
  const cleanTitle = sanitizeString(input.title, VALIDATION_LIMITS.titleMax);
  if (cleanTitle.length < VALIDATION_LIMITS.titleMin) {
    throw new Error('Tournament title must be at least 3 characters.');
  }
  const cleanMap = sanitizeString(input.map, VALIDATION_LIMITS.mapMax);
  const cleanSponsor = sanitizeString(input.sponsorName, VALIDATION_LIMITS.brandNameMax);
  const cleanReward = sanitizeString(input.rewardSummary, VALIDATION_LIMITS.rewardMax);
  const cleanRules = sanitizeString(input.rules, VALIDATION_LIMITS.rulesMax);
  const safeMaxSlots = Math.min(100, Math.max(Math.max(2, input.joinedCount), Math.round(input.maxSlots)));
  const entryType: MatchEntryType = input.entryType === 'paid' ? 'paid' : 'free';
  const entryFee = entryType === 'paid' ? Math.max(1, clampCoinAmount(input.entryFee, 10)) : 0;
  const perKillReward = clampCoinAmount(input.perKillReward, 0);
  const winnerPrize = clampCoinAmount(input.winnerPrize, 10);

  const updatePayload: Record<string, unknown> = {
    title: cleanTitle,
    game: input.game,
    mode: input.mode,
    map: cleanMap,
    entryType,
    entryFee,
    perKillReward,
    winnerPrize,
    rewardSummary: cleanReward || `Proposed Winner Reward ${winnerPrize} Coins`,
    maxSlots: safeMaxSlots,
    scheduledAt: input.scheduledAt,
    status: input.status,
    rules: cleanRules || 'Fair play only. No emulators, teaming, or third-party tools.',
    updatedAt: serverTimestamp(),
  };
  if (cleanSponsor) updatePayload.sponsorName = cleanSponsor;

  try {
    await updateDoc(doc(db, 'tournaments', input.tournamentId), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tournaments/${input.tournamentId}`);
  }
}

export async function deleteTournamentAdmin(tournamentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tournaments', tournamentId, 'roomCredentials', 'info')).catch(() => {});
    await deleteDoc(doc(db, 'tournaments', tournamentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tournaments/${tournamentId}`);
  }
}

export async function saveRoomCredentials(
  tournamentId: string,
  input: {
    roomId: string;
    roomPassword: string;
    serverRegion: string;
    notes: string;
    isReleased: boolean;
  }
): Promise<void> {
  const cleanRoomId = sanitizeString(input.roomId, 40);
  const cleanPass = sanitizeString(input.roomPassword, 40);
  const cleanRegion = sanitizeString(input.serverRegion, 40) || 'India';
  const cleanNotes = sanitizeString(input.notes, VALIDATION_LIMITS.notesMax);

  if (!cleanRoomId || !cleanPass) {
    throw new Error('Room ID and Password are required.');
  }

  const batch = writeBatch(db);
  const credRef = doc(db, 'tournaments', tournamentId, 'roomCredentials', 'info');
  const tournRef = doc(db, 'tournaments', tournamentId);

  const payload: Record<string, unknown> = {
    roomId: cleanRoomId,
    roomPassword: cleanPass,
    serverRegion: cleanRegion,
    isReleased: input.isReleased,
    updatedAt: serverTimestamp(),
  };
  if (cleanNotes) payload.notes = cleanNotes;

  batch.set(credRef, payload);
  batch.update(tournRef, {
    roomReleased: input.isReleased,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `tournaments/${tournamentId}/roomCredentials/info`
    );
  }
}

export async function reviewRegistration(input: {
  tournamentId: string;
  registration: Registration;
  decision: 'approved' | 'rejected';
  assignedSlot: number;
}): Promise<void> {
  const { tournamentId, registration, decision, assignedSlot } = input;
  const regRef = doc(db, 'tournaments', tournamentId, 'registrations', registration.userId);
  const tournRef = doc(db, 'tournaments', tournamentId);

  try {
    await runTransaction(db, async (tx) => {
      const regSnap = await tx.get(regRef);
      const tournSnap = await tx.get(tournRef);
      if (!regSnap.exists() || !tournSnap.exists()) {
        throw new Error('Registration or tournament not found.');
      }

      const freshReg = regSnap.data() as Registration;
      const freshTourn = tournSnap.data() as Tournament;

      tx.update(regRef, {
        status: decision,
        slotNumber: decision === 'approved' ? Math.max(1, assignedSlot) : 0,
        updatedAt: serverTimestamp(),
      });

      if (decision === 'rejected' && freshReg.status !== 'rejected') {
        tx.update(tournRef, {
          joinedCount: Math.max(0, freshTourn.joinedCount - 1),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `tournaments/${tournamentId}/registrations/${registration.userId}`
    );
  }
}

export interface PublishResultEntry {
  userId: string;
  playerIgn: string;
  teamName?: string;
  placement: number;
  kills: number;
  placementPoints: number;
  killPoints: number;
  totalPoints: number;
  sponsorAward?: string;
  verifiedWinner?: boolean;
}

export async function publishTournamentResults(input: {
  tournament: Tournament;
  entries: PublishResultEntry[];
  adminUid: string;
}): Promise<void> {
  const { tournament, entries, adminUid } = input;
  if (entries.length === 0) {
    throw new Error('Add at least one player result before publishing.');
  }

  const tournRef = doc(db, 'tournaments', tournament.tournamentId);

  try {
    await runTransaction(db, async (tx) => {
      const tournSnap = await tx.get(tournRef);
      if (!tournSnap.exists()) throw new Error('Tournament not found.');

      const pubSnaps = await Promise.all(
        entries.map((e) => tx.get(doc(db, 'public_profiles', e.userId)))
      );

      entries.forEach((entry, idx) => {
        const resultId = entry.userId;
        const resultRef = doc(db, 'tournaments', tournament.tournamentId, 'results', resultId);
        const cleanAward = sanitizeString(
          entry.sponsorAward || '',
          VALIDATION_LIMITS.sponsorAwardMax
        );
        const placement = Math.max(1, Math.round(entry.placement));

        const resultPayload: Record<string, unknown> = {
          resultId,
          tournamentId: tournament.tournamentId,
          tournamentTitle: sanitizeString(tournament.title, VALIDATION_LIMITS.titleMax),
          game: tournament.game,
          userId: entry.userId,
          playerIgn: sanitizeString(entry.playerIgn, VALIDATION_LIMITS.ignMax),
          placement,
          kills: Math.max(0, Math.round(entry.kills)),
          placementPoints: Math.max(0, entry.placementPoints),
          killPoints: Math.max(0, entry.killPoints),
          totalPoints: Math.max(0, entry.totalPoints),
          verifiedWinner: Boolean(entry.verifiedWinner ?? placement === 1),
          publishedBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (entry.teamName) {
          resultPayload.teamName = sanitizeString(entry.teamName, VALIDATION_LIMITS.squadNameMax);
        }
        if (cleanAward) {
          resultPayload.sponsorAward = cleanAward;
        }
        tx.set(resultRef, resultPayload);

        const pubSnap = pubSnaps[idx];
        const pubRef = doc(db, 'public_profiles', entry.userId);
        if (pubSnap.exists()) {
          const prev = pubSnap.data() as PublicProfile;
          tx.update(pubRef, {
            matchesPlayed: prev.matchesPlayed + 1,
            wins: prev.wins + (placement === 1 ? 1 : 0),
            totalKills: prev.totalKills + Math.max(0, Math.round(entry.kills)),
            totalPoints: prev.totalPoints + Math.max(0, entry.totalPoints),
            updatedAt: serverTimestamp(),
          });
        }
      });

      tx.update(tournRef, {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `tournaments/${tournament.tournamentId}/results`
    );
  }
}

// --- Active Player Wallet & Verification Ledger ---

export async function ensurePlayerWallet(userId: string): Promise<void> {
  const walletRef = doc(db, 'wallets', userId);
  try {
    const snap = await getDoc(walletRef);
    if (!snap.exists()) {
      await setDoc(walletRef, {
        uid: userId,
        balance: 0,
        totalRewardsEarned: 0,
        totalDeposited: 0,
        totalWithdrawn: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallets/${userId}`);
  }
}

export function subscribePlayerWallet(
  userId: string,
  onData: (wallet: PlayerWallet | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'wallets', userId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as PlayerWallet) : null);
    },
    (err) => handleFirestoreError(err, OperationType.GET, `wallets/${userId}`)
  );
}

export function subscribeUserWalletTransactions(
  userId: string,
  onData: (txs: WalletTransaction[]) => void
): () => void {
  const q = query(
    collection(db, 'wallet_transactions'),
    where('userId', '==', userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as WalletTransaction);
      list.sort((a, b) => b.txId.localeCompare(a.txId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'wallet_transactions')
  );
}

export function subscribeAllWalletTransactionsAdmin(
  onData: (txs: WalletTransaction[]) => void
): () => void {
  return onSnapshot(
    collection(db, 'wallet_transactions'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as WalletTransaction);
      list.sort((a, b) => b.txId.localeCompare(a.txId));
      onData(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'wallet_transactions')
  );
}

export async function fetchAllPublicProfilesAdmin(): Promise<PublicProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'public_profiles'));
    const list = snap.docs.map((d) => d.data() as PublicProfile);
    list.sort((a, b) => a.ign.localeCompare(b.ign));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'public_profiles');
  }
}

export async function fetchAllUsersAdmin(): Promise<UserPrivateProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'users'));
    const list = snap.docs.map((d) => d.data() as UserPrivateProfile);
    list.sort((a, b) => a.ign.localeCompare(b.ign));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchAllWalletsAdmin(): Promise<Record<string, PlayerWallet>> {
  try {
    const snap = await getDocs(collection(db, 'wallets'));
    const map: Record<string, PlayerWallet> = {};
    snap.docs.forEach((d) => {
      const w = d.data() as PlayerWallet;
      map[w.uid] = w;
    });
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'wallets');
  }
}

export async function setPlayerAccountStatusAdmin(
  userId: string,
  status: AccountStatus
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', userId), {
    accountStatus: status,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'public_profiles', userId), {
    accountStatus: status,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function updateWalletUpiId(userId: string, upiId: string): Promise<void> {
  const cleanUpi = sanitizeString(upiId, VALIDATION_LIMITS.upiIdMax);
  if (!isValidUpiId(cleanUpi)) {
    throw new Error('Enter a valid UPI ID (e.g. name@okaxis, 9876543210@ybl, or user@paytm).');
  }

  const walletRef = doc(db, 'wallets', userId);
  try {
    const snap = await getDoc(walletRef);
    if (!snap.exists()) {
      await setDoc(walletRef, {
        uid: userId,
        balance: 0,
        totalRewardsEarned: 0,
        totalDeposited: 0,
        totalWithdrawn: 0,
        upiId: cleanUpi,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(walletRef, {
        upiId: cleanUpi,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallets/${userId}`);
  }
}

export async function submitWalletRequest(input: {
  userId: string;
  userIgn: string;
  type: 'deposit_request' | 'withdrawal_request';
  amount: number;
  referenceCode: string;
  note?: string;
  paymentMode?: PaymentMode;
  gatewayOrderId?: string;
  idempotencyKey?: string;
  realMoneyEnabled?: boolean;
}): Promise<string> {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
    throw new Error('Amount must be between ₹10 and ₹100,000.');
  }

  const cleanRef = sanitizeString(input.referenceCode, VALIDATION_LIMITS.txRefMax);
  const cleanIgn = sanitizeString(input.userIgn, VALIDATION_LIMITS.ignMax);
  const cleanNote = sanitizeString(input.note || '', VALIDATION_LIMITS.txNoteMax);
  const paymentMode: PaymentMode = input.paymentMode === 'gateway_live' ? 'gateway_live' : 'demo';

  if (input.type === 'deposit_request') {
    if (paymentMode === 'gateway_live' && !input.realMoneyEnabled) {
      throw new Error(
        'Real-money deposits are disabled pending legal and payment gateway compliance. Use Demo Mode.'
      );
    }
    if (cleanRef.length < 4) {
      throw new Error('Enter a valid Order Reference / UTR (at least 4 characters).');
    }
  } else {
    if (!isValidUpiId(cleanRef)) {
      throw new Error('Enter a valid destination UPI ID (e.g. player@okaxis or mobile@ybl).');
    }
    const walletSnap = await getDoc(doc(db, 'wallets', input.userId));
    if (!walletSnap.exists()) {
      throw new Error('Your wallet is not initialized yet.');
    }
    const walletData = walletSnap.data() as PlayerWallet;
    if (walletData.balance < amount) {
      throw new Error(`Insufficient wallet balance (Available: ₹${walletData.balance}).`);
    }
  }

  const txId = makeId(input.type === 'deposit_request' ? 'dep' : 'wdl');

  if (input.type === 'deposit_request') {
    const rawKey = input.idempotencyKey?.trim() || cleanRef;
    const refKey = makeSafeRefKey(paymentMode === 'demo' ? 'demo_ref' : 'live_ref', rawKey);
    const refDoc = doc(db, 'deposit_refs', refKey);
    const txDoc = doc(db, 'wallet_transactions', txId);

    const payload: Record<string, unknown> = {
      txId,
      userId: input.userId,
      userIgn: cleanIgn.length >= 2 ? cleanIgn : 'Player',
      type: 'deposit_request',
      amount,
      status: 'pending_verification',
      referenceCode: cleanRef,
      paymentMode,
      idempotencyKey: refKey,
      gatewayVerified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.gatewayOrderId) {
      payload.gatewayOrderId = sanitizeString(input.gatewayOrderId, 100);
    }
    if (cleanNote) payload.note = cleanNote;

    try {
      await runTransaction(db, async (tx) => {
        const existingRef = await tx.get(refDoc);
        if (existingRef.exists()) {
          throw new Error(
            'Duplicate transaction blocked: this order or reference ID has already been submitted.'
          );
        }
        tx.set(refDoc, {
          refKey,
          userId: input.userId,
          txId,
          paymentMode,
          createdAt: serverTimestamp(),
        });
        tx.set(txDoc, payload);
      });
      return txId;
    } catch (error) {
      if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.CREATE, `wallet_transactions/${txId}`);
    }
  }

  const payload: Record<string, unknown> = {
    txId,
    userId: input.userId,
    userIgn: cleanIgn.length >= 2 ? cleanIgn : 'Player',
    type: 'withdrawal_request',
    amount,
    status: 'pending_verification',
    referenceCode: cleanRef,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanNote) payload.note = cleanNote;

  try {
    await setDoc(doc(db, 'wallet_transactions', txId), payload);
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `wallet_transactions/${txId}`);
  }
}

export async function creditPlayerWalletAdmin(input: {
  userId: string;
  userIgn: string;
  amount: number;
  referenceCode: string;
  note?: string;
  tournamentId?: string;
  adminUid: string;
}): Promise<string> {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    throw new Error('Reward credit amount must be between ₹1 and ₹100,000.');
  }
  const cleanRef =
    sanitizeString(input.referenceCode, VALIDATION_LIMITS.txRefMax) || 'Verified Match Reward';
  const cleanIgn = sanitizeString(input.userIgn, VALIDATION_LIMITS.ignMax);
  const cleanNote = sanitizeString(input.note || '', VALIDATION_LIMITS.txNoteMax);
  const txId = makeId('wtx');

  const walletRef = doc(db, 'wallets', input.userId);
  const txRef = doc(db, 'wallet_transactions', txId);

  try {
    await runTransaction(db, async (tx) => {
      const walletSnap = await tx.get(walletRef);
      if (walletSnap.exists()) {
        const w = walletSnap.data() as PlayerWallet;
        tx.update(walletRef, {
          balance: w.balance + amount,
          totalRewardsEarned: w.totalRewardsEarned + amount,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(walletRef, {
          uid: input.userId,
          balance: amount,
          totalRewardsEarned: amount,
          totalDeposited: 0,
          totalWithdrawn: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const txPayload: Record<string, unknown> = {
        txId,
        userId: input.userId,
        userIgn: cleanIgn.length >= 2 ? cleanIgn : 'Player',
        type: 'reward_credit',
        amount,
        status: 'approved',
        referenceCode: cleanRef,
        processedBy: input.adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanNote) txPayload.note = cleanNote;
      if (input.tournamentId) txPayload.tournamentId = input.tournamentId;

      tx.set(txRef, txPayload);
    });
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `wallet_transactions/${txId}`);
  }
}

export async function reviewWalletTransactionAdmin(input: {
  tx: WalletTransaction;
  decision: Exclude<WalletTxStatus, 'pending_verification'>;
  adminNote?: string;
  adminUid: string;
}): Promise<void> {
  const { tx: targetTx, decision, adminNote, adminUid } = input;
  const txRef = doc(db, 'wallet_transactions', targetTx.txId);
  const walletRef = doc(db, 'wallets', targetTx.userId);
  const cleanNote = sanitizeString(adminNote || '', VALIDATION_LIMITS.txNoteMax);

  try {
    await runTransaction(db, async (tx) => {
      const txSnap = await tx.get(txRef);
      if (!txSnap.exists()) throw new Error('Transaction record not found.');
      const freshTx = txSnap.data() as WalletTransaction;
      if (freshTx.status !== 'pending_verification') {
        throw new Error('This transaction has already been processed.');
      }

      const walletSnap = await tx.get(walletRef);

      if (decision === 'approved') {
        if (freshTx.type === 'deposit_request') {
          if (walletSnap.exists()) {
            const w = walletSnap.data() as PlayerWallet;
            tx.update(walletRef, {
              balance: w.balance + freshTx.amount,
              totalDeposited: w.totalDeposited + freshTx.amount,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(walletRef, {
              uid: freshTx.userId,
              balance: freshTx.amount,
              totalRewardsEarned: 0,
              totalDeposited: freshTx.amount,
              totalWithdrawn: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else if (freshTx.type === 'withdrawal_request') {
          if (!walletSnap.exists()) {
            throw new Error('Player wallet not initialized.');
          }
          const w = walletSnap.data() as PlayerWallet;
          if (w.balance < freshTx.amount) {
            throw new Error(`Insufficient wallet balance (₹${w.balance}).`);
          }
          tx.update(walletRef, {
            balance: w.balance - freshTx.amount,
            totalWithdrawn: w.totalWithdrawn + freshTx.amount,
            updatedAt: serverTimestamp(),
          });
        }
      }

      const txUpdate: Record<string, unknown> = {
        status: decision,
        processedBy: adminUid,
        updatedAt: serverTimestamp(),
      };
      if (freshTx.type === 'deposit_request') {
        txUpdate.gatewayVerified = decision === 'approved';
      }
      if (cleanNote) {
        txUpdate.adminNote = cleanNote;
      }
      tx.update(txRef, txUpdate);
    });
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `wallet_transactions/${targetTx.txId}`
    );
  }
}

// --- Referral Program (10 Coins Per Verified Player Invite) ---

export async function ensureUserReferralCode(uid: string, rawIgn: string): Promise<string> {
  const cleanIgn = sanitizeString(rawIgn || 'Player', VALIDATION_LIMITS.ignMax);
  const ownerIgn = cleanIgn.length >= 2 ? cleanIgn : 'Player';
  const cleanedUid = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const candidates = [
    generateReferralCode(uid),
    `LEG-${(cleanedUid.slice(0, 8) || 'PLAYER01').padEnd(8, 'X')}`,
    `LEG-${(cleanedUid.slice(0, 10) || 'PLAYER0001').padEnd(10, 'X')}`,
  ];

  for (const code of candidates) {
    const ref = doc(db, 'referral_codes', code);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as ReferralCodeDoc;
        if (data.ownerUid === uid) {
          return code;
        }
        continue;
      }
      await setDoc(ref, {
        code,
        ownerUid: uid,
        ownerIgn,
        createdAt: serverTimestamp(),
      });
      return code;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `referral_codes/${code}`);
    }
  }
  throw new Error('Unable to generate a unique referral code right now.');
}

function sortByCreatedAtDesc(items: ReferralRecord[]): ReferralRecord[] {
  const toMs = (ts: unknown): number => {
    if (!ts) return 0;
    if (typeof ts === 'object' && ts !== null) {
      if ('toMillis' in ts && typeof (ts as { toMillis: unknown }).toMillis === 'function') {
        try {
          return (ts as { toMillis: () => number }).toMillis();
        } catch {
          return 0;
        }
      }
      if ('seconds' in ts && typeof (ts as { seconds: unknown }).seconds === 'number') {
        return (ts as { seconds: number }).seconds * 1000;
      }
    }
    return 0;
  };
  return [...items].sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
}

export function subscribeMyReferrals(
  uid: string,
  onData: (items: ReferralRecord[]) => void
): () => void {
  const q = query(
    collection(db, 'referrals'),
    where('referrerUid', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as ReferralRecord);
      onData(sortByCreatedAtDesc(rows));
    },
    (error) => {
      console.error('Failed to subscribe my referrals:', error);
    }
  );
}

export function subscribeMyAppliedReferral(
  uid: string,
  onData: (item: ReferralRecord | null) => void
): () => void {
  return onSnapshot(
    doc(db, 'referrals', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as ReferralRecord) : null);
    },
    (error) => {
      console.error('Failed to subscribe applied referral:', error);
    }
  );
}

export function subscribeAllReferralsAdmin(
  onData: (items: ReferralRecord[]) => void
): () => void {
  const q = query(
    collection(db, 'referrals'),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ReferralRecord));
    },
    (error) => {
      console.error('Failed to subscribe referrals admin:', error);
    }
  );
}

export async function applyReferralCode(input: {
  referredUid: string;
  referredIgn: string;
  code: string;
}): Promise<void> {
  const cleanCode = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!/^[A-Z0-9_-]{4,24}$/.test(cleanCode)) {
    throw new Error('Please enter a valid referral code (e.g. LEG-ABC123).');
  }
  const cleanIgn = sanitizeString(input.referredIgn || 'Player', VALIDATION_LIMITS.ignMax);
  const referredIgn = cleanIgn.length >= 2 ? cleanIgn : 'Player';

  const myReferralRef = doc(db, 'referrals', input.referredUid);
  const existingSnap = await getDoc(myReferralRef);
  if (existingSnap.exists()) {
    throw new Error('You have already applied a referral code on this account.');
  }

  const codeRef = doc(db, 'referral_codes', cleanCode);
  const codeSnap = await getDoc(codeRef);
  if (!codeSnap.exists()) {
    throw new Error('Referral code not found. Check the code and try again.');
  }
  const codeData = codeSnap.data() as ReferralCodeDoc;
  if (codeData.ownerUid === input.referredUid) {
    throw new Error('You cannot use your own referral code.');
  }

  try {
    await setDoc(myReferralRef, {
      referralId: input.referredUid,
      referredUid: input.referredUid,
      referredIgn,
      referrerUid: codeData.ownerUid,
      referrerIgn: codeData.ownerIgn,
      referrerCode: cleanCode,
      rewardAmount: REFERRAL_REWARD_COINS,
      status: 'pending_verification',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `referrals/${input.referredUid}`);
  }
}

export async function reviewReferralAdmin(input: {
  referral: ReferralRecord;
  decision: 'approved' | 'rejected';
  adminNote?: string;
  adminUid: string;
}): Promise<void> {
  const { referral, decision, adminNote, adminUid } = input;
  const referralRef = doc(db, 'referrals', referral.referralId);
  const walletRef = doc(db, 'wallets', referral.referrerUid);
  const txId = makeId('wtx_ref');
  const txRef = doc(db, 'wallet_transactions', txId);
  const cleanNote = sanitizeString(adminNote || '', VALIDATION_LIMITS.txNoteMax);

  try {
    await runTransaction(db, async (tx) => {
      const refSnap = await tx.get(referralRef);
      if (!refSnap.exists()) {
        throw new Error('Referral record not found.');
      }
      const fresh = refSnap.data() as ReferralRecord;
      if (fresh.status !== 'pending_verification') {
        throw new Error('This referral has already been reviewed.');
      }

      const walletSnap = await tx.get(walletRef);

      if (decision === 'approved') {
        const reward = REFERRAL_REWARD_COINS;
        if (walletSnap.exists()) {
          const w = walletSnap.data() as PlayerWallet;
          tx.update(walletRef, {
            balance: w.balance + reward,
            totalRewardsEarned: w.totalRewardsEarned + reward,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(walletRef, {
            uid: fresh.referrerUid,
            balance: reward,
            totalRewardsEarned: reward,
            totalDeposited: 0,
            totalWithdrawn: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const txPayload: Record<string, unknown> = {
          txId,
          userId: fresh.referrerUid,
          userIgn: fresh.referrerIgn,
          type: 'reward_credit',
          amount: reward,
          status: 'approved',
          referenceCode: `REF_${fresh.referredUid.slice(0, 12)}`,
          note: `Referral reward (+${reward} coins) for inviting ${fresh.referredIgn}`,
          processedBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        tx.set(txRef, txPayload);
      }

      const refUpdate: Record<string, unknown> = {
        status: decision,
        processedBy: adminUid,
        updatedAt: serverTimestamp(),
      };
      if (cleanNote) {
        refUpdate.adminNote = cleanNote;
      }
      tx.update(referralRef, refUpdate);
    });
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `referrals/${referral.referralId}`);
  }
}


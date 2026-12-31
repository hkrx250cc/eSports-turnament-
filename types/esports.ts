export type GameTitle = 'Free Fire MAX';
export type MatchMode = 'Solo' | 'Duo' | 'Squad' | 'CS Headshot';
export type MatchEntryType = 'free' | 'paid';
export type TournamentStatus = 'upcoming' | 'live' | 'completed' | 'cancelled';
export type RegistrationStatus = 'pending' | 'approved' | 'rejected';
export type SponsorTier = 'Title Sponsor' | 'Official Partner' | 'Community Ad';
export type SponsorPlacement = 'arena_banner' | 'schedule_spotlight' | 'leaderboard_partner';
export type SponsorGameFocus = 'All Games' | GameTitle;

export type NotificationCategory = 'Tournament' | 'Room Alert' | 'Results' | 'Policy & Legal';
export type NotificationAudience = 'all' | GameTitle;
export type VerificationStatus = 'pending_review' | 'verified' | 'rejected';
export type SupportCategory =
  | 'Room Issue'
  | 'Kill & Result Dispute'
  | 'Account & IGN'
  | 'Sponsorship'
  | 'General';
export type SupportStatus = 'open' | 'in_review' | 'resolved';
export type WalletTxType =
  | 'reward_credit'
  | 'deposit_request'
  | 'withdrawal_request'
  | 'admin_adjustment';
export type WalletTxStatus = 'pending_verification' | 'approved' | 'rejected';
export type AccountStatus = 'active' | 'suspended';
export type PaymentMode = 'demo' | 'gateway_live';
export type ReferralStatus = 'pending_verification' | 'approved' | 'rejected';

export const REFERRAL_REWARD_COINS = 10;

export function generateReferralCode(uid: string): string {
  const cleaned = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (cleaned.slice(0, 6) || 'PLAYER').padEnd(6, 'X');
  return `LEG-${suffix}`;
}

export const SUPER_ADMIN_EMAILS = [
  'rakeshrawat77907@gmail.com',
  'puranrawat77907@gmail.com',
] as const;

export function isSuperAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return (SUPER_ADMIN_EMAILS as readonly string[]).includes(email.trim().toLowerCase());
}

export const ASSETS = {
  appLogo: '/assets/aistudio/71396_2__c6e71ac4.png',
  fullMapBermuda: '/assets/aistudio/4922f7fdb6a289a68e1f1e10e8d0b0fb_5111a1e1.jpg',
  csHeadshot: '/assets/aistudio/9c38b502fc394e091f3f8b5a085840aa_97445435.jpg',
  heroArena: '/src/assets/images/hero_esports_arena_1796410698360.jpg',
  freeFireMax: '/src/assets/images/game_freefire_max_1796410698302.jpg',
  trophyCrest: '/src/assets/images/trophy_champion_crest_1796410699430.jpg',
  promoCrimsonArena: '/src/assets/images/promo_banner_crimson_arena_1796414536944.jpg',
  promoSoloRush: '/assets/aistudio/da8b1d45d750a4b928bd1d6634601a6e_692812a5.jpg',
  promoRewardsTrophy: '/src/assets/images/promo_banner_rewards_trophy_1796414537021.jpg',
  playerAvatar: '/src/assets/images/player_avatar_crimson_1796414537733.jpg',
} as const;

export function getTournamentArtwork(t: { mode?: string; map?: string }): string {
  const mapName = (t.map || '').toLowerCase();
  if (t.mode === 'CS Headshot') return ASSETS.csHeadshot;
  if (t.mode === 'Solo') return ASSETS.promoSoloRush;
  if (
    mapName.includes('bermuda') ||
    mapName.includes('purgatory') ||
    mapName.includes('kalahari') ||
    mapName.includes('alpine') ||
    mapName.includes('nexterra') ||
    t.mode === 'Duo' ||
    t.mode === 'Squad'
  ) {
    return ASSETS.fullMapBermuda;
  }
  return ASSETS.fullMapBermuda;
}

export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  ignMin: 2,
  ignMax: 32,
  displayNameMax: 80,
  gameUidMin: 4,
  gameUidMax: 24,
  squadNameMax: 40,
  phoneMax: 20,
  titleMin: 3,
  titleMax: 100,
  mapMin: 2,
  mapMax: 40,
  rulesMax: 1200,
  notesMax: 300,
  teammatesMax: 3,
  brandNameMin: 2,
  brandNameMax: 60,
  taglineMin: 4,
  taglineMax: 160,
  rewardMax: 80,
  ctaLabelMin: 2,
  ctaLabelMax: 32,
  urlMax: 300,
  sponsorAwardMax: 60,
  notifTitleMin: 3,
  notifTitleMax: 80,
  notifMsgMin: 4,
  notifMsgMax: 300,
  proofRefMin: 4,
  proofRefMax: 200,
  adminNoteMax: 200,
  subjectMin: 3,
  subjectMax: 100,
  ticketMsgMin: 8,
  ticketMsgMax: 600,
  adminReplyMax: 400,
  legalReasonMin: 4,
  legalReasonMax: 240,
  adUnitMax: 80,
  upiIdMax: 80,
  txRefMin: 2,
  txRefMax: 100,
  txNoteMax: 240,
  apkUrlMax: 300,
  apkVersionMax: 24,
  youtubeUrlMax: 300,
  youtubeLabelMax: 40,
} as const;

export const GAME_MAPS: Record<GameTitle, string[]> = {
  'Free Fire MAX': ['Bermuda', 'Purgatory', 'Kalahari', 'Alpine', 'NeXTerra'],
};

export interface AppRewardConfig {
  configId: string;
  freeWinnerRewardProposal: number;
  paidEntryProposal: number;
  paidPerKillProposal: number;
  paidWinnerBonusProposal: number;
  paidSectionLocked: boolean;
  realMoneyEnabled?: boolean;
  legalLockReason: string;
  adMobEnabled: boolean;
  adMobBannerUnitId?: string;
  adMobInterstitialUnitId?: string;
  merchantUpiId?: string;
  apkDownloadUrl?: string;
  apkVersion?: string;
  youtubeLiveUrl?: string;
  youtubeLiveLabel?: string;
  updatedBy: string;
  updatedAt: unknown;
}

export const DEFAULT_REWARD_CONFIG: AppRewardConfig = {
  configId: 'rewards',
  freeWinnerRewardProposal: 10,
  paidEntryProposal: 10,
  paidPerKillProposal: 10,
  paidWinnerBonusProposal: 10,
  paidSectionLocked: false,
  realMoneyEnabled: false,
  legalLockReason:
    'Paid match entries are verified manually by the Owner Admin before Room ID & Password unlock. No automatic coin deduction occurs.',
  adMobEnabled: true,
  adMobBannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
  adMobInterstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',
  merchantUpiId: '',
  apkDownloadUrl: '',
  apkVersion: 'v1.0.0',
  youtubeLiveUrl: '',
  youtubeLiveLabel: 'LIVE STREAM',
  updatedBy: 'system',
  updatedAt: null,
};

export interface UserPrivateProfile {
  uid: string;
  email: string;
  displayName: string;
  ign: string;
  freeFireUid?: string;
  preferredGame: GameTitle;
  preferredMode: MatchMode;
  squadName?: string;
  phone?: string;
  accountStatus?: AccountStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PublicProfile {
  uid: string;
  ign: string;
  squadName?: string;
  preferredGame: GameTitle;
  freeFireUid?: string;
  accountStatus?: AccountStatus;
  matchesPlayed: number;
  wins: number;
  totalKills: number;
  totalPoints: number;
  updatedAt: unknown;
}

export interface PlayerWallet {
  uid: string;
  balance: number;
  totalRewardsEarned: number;
  totalDeposited: number;
  totalWithdrawn: number;
  upiId?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface WalletTransaction {
  txId: string;
  userId: string;
  userIgn: string;
  type: WalletTxType;
  amount: number;
  status: WalletTxStatus;
  referenceCode: string;
  note?: string;
  adminNote?: string;
  paymentMode?: PaymentMode;
  gatewayOrderId?: string;
  idempotencyKey?: string;
  gatewayVerified?: boolean;
  tournamentId?: string;
  processedBy?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Sponsorship {
  sponsorId: string;
  brandName: string;
  tagline: string;
  tier: SponsorTier;
  placement: SponsorPlacement;
  gameFocus: SponsorGameFocus;
  rewardPerk?: string;
  ctaLabel: string;
  targetUrl: string;
  isActive: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface NotificationItem {
  notificationId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  audience: NotificationAudience;
  createdBy: string;
  createdAt: unknown;
}

export interface WinnerVerification {
  verificationId: string;
  tournamentId: string;
  tournamentTitle: string;
  game: GameTitle;
  userId: string;
  playerIgn: string;
  placement: number;
  kills: number;
  proofReference: string;
  screenshotDataUrl?: string;
  screenshotMime?: 'image/jpeg' | 'image/png';
  screenshotFileName?: string;
  proposedRewardAmount: number;
  status: VerificationStatus;
  verifiedPlacement?: number;
  verifiedKills?: number;
  isWinner?: boolean;
  leaderboardUpdated?: boolean;
  adminNote?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export function getPlacementPoints(rank: number): number {
  const table: Record<number, number> = {
    1: 15,
    2: 12,
    3: 10,
    4: 8,
    5: 6,
    6: 4,
    7: 2,
    8: 1,
  };
  return table[rank] ?? 0;
}

export function getVerificationId(tournamentId: string, userId: string): string {
  return `wv_${tournamentId}_${userId}`;
}

export interface SupportTicket {
  ticketId: string;
  userId: string;
  userIgn: string;
  userEmail: string;
  category: SupportCategory;
  subject: string;
  message: string;
  status: SupportStatus;
  adminReply?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Tournament {
  tournamentId: string;
  title: string;
  game: GameTitle;
  mode: MatchMode;
  map: string;
  entryType?: MatchEntryType;
  entryFee?: number;
  perKillReward?: number;
  winnerPrize?: number;
  sponsorName?: string;
  rewardSummary: string;
  maxSlots: number;
  joinedCount: number;
  scheduledAt: string;
  status: TournamentStatus;
  rules: string;
  roomReleased: boolean;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export function isPaidTournament(
  t: Pick<Tournament, 'entryType' | 'entryFee'>
): boolean {
  if (t.entryType === 'paid') return true;
  if (t.entryType === 'free') return false;
  return typeof t.entryFee === 'number' && t.entryFee > 0;
}

export interface RoomCredentials {
  roomId: string;
  roomPassword: string;
  serverRegion: string;
  notes?: string;
  isReleased: boolean;
  updatedAt: unknown;
}

export interface Registration {
  registrationId: string;
  tournamentId: string;
  tournamentTitle: string;
  game: GameTitle;
  mode: MatchMode;
  userId: string;
  playerIgn: string;
  gameUid: string;
  teamName?: string;
  teammates: string[];
  status: RegistrationStatus;
  slotNumber: number;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface MatchResult {
  resultId: string;
  tournamentId: string;
  tournamentTitle: string;
  game: GameTitle;
  userId: string;
  playerIgn: string;
  teamName?: string;
  placement: number;
  kills: number;
  placementPoints: number;
  killPoints: number;
  totalPoints: number;
  sponsorAward?: string;
  verifiedWinner: boolean;
  publishedBy: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ReferralCodeDoc {
  code: string;
  ownerUid: string;
  ownerIgn: string;
  createdAt: unknown;
}

export interface ReferralRecord {
  referralId: string;
  referredUid: string;
  referredIgn: string;
  referrerUid: string;
  referrerIgn: string;
  referrerCode: string;
  rewardAmount: number;
  status: ReferralStatus;
  processedBy?: string;
  adminNote?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidUpiId(upiId: string): boolean {
  return /^[a-zA-Z0-9._-]{2,48}@[a-zA-Z0-9]{2,30}$/.test(upiId.trim());
}

export function formatScheduleDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';

  const formatDate = (date: Date): string => {
    if (Number.isNaN(date.getTime())) return 'Recent';
    return date.toLocaleString('en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  try {
    if (ts instanceof Date) {
      return formatDate(ts);
    }
    if (typeof ts === 'string' || typeof ts === 'number') {
      return formatDate(new Date(ts));
    }
    if (typeof ts === 'object' && ts !== null) {
      if ('toDate' in ts && typeof (ts as { toDate: unknown }).toDate === 'function') {
        return formatDate((ts as { toDate: () => Date }).toDate());
      }
      if ('seconds' in ts && typeof (ts as { seconds: unknown }).seconds === 'number') {
        return formatDate(new Date((ts as { seconds: number }).seconds * 1000));
      }
    }
  } catch {
    return 'Recent';
  }
  return 'Recent';
}

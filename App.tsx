import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  Gamepad2,
  Home,
  Plus,
  Shield,
  Trophy,
  User,
  Wallet,
  Youtube,
} from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthModal } from './components/AuthModal';
import { YouTubeLiveModal } from './components/YouTubeLiveModal';
import { EarnView } from './components/EarnView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LeaderboardAndResultsView } from './components/LeaderboardAndResultsView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { ResilientImage } from './components/ResilientImage';
import { MyMatchesView, ScheduleView } from './components/ScheduleAndMatchesView';
import { SplashScreen } from './components/SplashScreen';
import {
  SupportAndLegalView,
  SupportLegalSection,
} from './components/SupportAndLegalView';
import { TournamentDetailModal } from './components/TournamentDetailModal';
import { TournamentListView } from './components/TournamentListView';
import { WalletView } from './components/WalletView';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  ensurePlayerWallet,
  fetchUserRegistrations,
  subscribeNotifications,
  subscribePlayerWallet,
  subscribeRewardConfig,
  subscribeSponsorships,
  subscribeTournaments,
  subscribeUserWalletTransactions,
} from './lib/esportsService';
import {
  ASSETS,
  AppRewardConfig,
  DEFAULT_REWARD_CONFIG,
  NotificationItem,
  PlayerWallet,
  Registration,
  Sponsorship,
  Tournament,
  WalletTransaction,
} from './types/esports';

type AppTab =
  | 'earn'
  | 'ranking'
  | 'play'
  | 'wallet'
  | 'account'
  | 'schedule'
  | 'matches'
  | 'notifications'
  | 'support'
  | 'admin';

const READ_NOTIFS_KEY = 'legends_esports_read_notifications';

function TournamentShell() {
  const { user, authLoading, profile, isSuperAdmin, setAuthModalOpen } = useAuth();
  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [legalSection, setLegalSection] = useState<SupportLegalSection>('support');
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [sponsors, setSponsors] = useState<Sponsorship[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [rewardConfig, setRewardConfig] = useState<AppRewardConfig>(DEFAULT_REWARD_CONFIG);
  const [wallet, setWallet] = useState<PlayerWallet | null>(null);
  const [walletTxs, setWalletTxs] = useState<WalletTransaction[]>([]);
  const [loadingTournaments, setLoadingTournaments] = useState(true);
  const [registrations, setRegistrations] = useState<Record<string, Registration>>({});
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [walletMode, setWalletMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [youtubeModalOpen, setYoutubeModalOpen] = useState(false);
  useEffect(() => {
    if (authLoading || user) return;

    const timer = window.setTimeout(() => {
      setAuthModalOpen(true);
    }, 2600);

    return () => window.clearTimeout(timer);
  }, [authLoading, user, setAuthModalOpen]);

  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(READ_NOTIFS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const refParam = new URLSearchParams(window.location.search).get('ref');
      if (refParam && /^[a-zA-Z0-9_-]{4,24}$/.test(refParam.trim())) {
        sessionStorage.setItem('legends_esports_pending_ref', refParam.trim().toUpperCase());
      }
    } catch {
      // ignore storage/URL errors
    }
    const unsubT = subscribeTournaments((data) => {
      setTournaments(data);
      setLoadingTournaments(false);
    });
    const unsubS = subscribeSponsorships(setSponsors);
    const unsubN = subscribeNotifications(setNotifications);
    const unsubR = subscribeRewardConfig(setRewardConfig);
    return () => {
      unsubT();
      unsubS();
      unsubN();
      unsubR();
    };
  }, []);

  const freeFireTournaments = useMemo(
    () => tournaments.filter((t) => t.game === 'Free Fire MAX'),
    [tournaments]
  );

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setWallet(null);
      setWalletTxs([]);
      return;
    }
    void ensurePlayerWallet(user.uid);
    const unsubW = subscribePlayerWallet(user.uid, setWallet);
    const unsubTx = subscribeUserWalletTransactions(user.uid, setWalletTxs);
    return () => {
      unsubW();
      unsubTx();
    };
  }, [user]);

  const refreshRegistrations = useCallback(async () => {
    if (!user || !user.emailVerified || tournaments.length === 0) {
      setRegistrations({});
      return;
    }
    const map = await fetchUserRegistrations(
      user.uid,
      tournaments.map((t) => t.tournamentId)
    );
    setRegistrations(map);
  }, [user, tournaments]);

  useEffect(() => {
    void refreshRegistrations();
  }, [refreshRegistrations]);

  const markNotifRead = (id: string) => {
    setReadNotifIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-100);
      try {
        localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable
      }
      return next;
    });
  };

  const markAllNotifsRead = () => {
    const allIds = notifications.map((n) => n.notificationId);
    setReadNotifIds(allIds);
    try {
      localStorage.setItem(READ_NOTIFS_KEY, JSON.stringify(allIds));
    } catch {
      // Storage unavailable
    }
  };

  const openSupportOrLegal = (section: SupportLegalSection) => {
    setLegalSection(section);
    setActiveTab('support');
  };

  const unreadCount = notifications.filter(
    (n) => !readNotifIds.includes(n.notificationId)
  ).length;

  const desktopNavItems: { id: AppTab; label: string }[] = [
    { id: 'play', label: 'Home' },
    { id: 'ranking', label: 'Ranking' },
    { id: 'schedule', label: 'Play' },
    { id: 'wallet', label: 'Wallet' },
    { id: 'account', label: 'Account' },
  ];

  // Matches reference bottom bar: Home · Ranking · Play · Wallet · Account
  const bottomNavItems: { id: AppTab; label: string; icon: typeof Gamepad2 }[] = [
    { id: 'play', label: 'Home', icon: Home },
    { id: 'ranking', label: 'Ranking', icon: Trophy },
    { id: 'schedule', label: 'Play', icon: Gamepad2 },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    { id: 'account', label: 'Account', icon: User },
  ];

  const playerGreetingName =
    profile?.ign || user?.displayName?.split(' ')[0] || "Legend's eSports";
  const walletCoins = wallet?.balance ?? 0;

  if (authLoading || !user) {
    return (
      <>
        <SplashScreen />
        <AuthModal />
      </>
    );
  }

  return (
    <div className="min-h-[100svh] w-full max-w-full overflow-x-clip bg-[#F8FAFC] text-slate-900 flex flex-col pb-24 md:pb-8 bg-[radial-gradient(ellipse_at_top,rgba(34,197,94,0.08)_0%,transparent_52%)]">
      <SplashScreen />

      {/* Top Header matching Screen 2 (solid opaque background avoids Android WebView sticky jitter) */}
      <header className="sticky top-0 z-30 h-16 w-full max-w-full bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto h-full px-2.5 sm:px-6 flex items-center justify-between gap-2 overflow-hidden">
          {/* Left: Glowing Avatar + Welcome Back */}
          <button
            type="button"
            onClick={() => (user ? setActiveTab('account') : setAuthModalOpen(true))}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer shrink"
          >
            <div className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-green-500 shadow-sm bg-white shrink-0">
              <ResilientImage
                src={user?.photoURL || ASSETS.appLogo}
                alt="Player Avatar"
                className="w-full h-full object-cover"
                fallbackLabel="LE"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] sm:text-[11px] text-slate-500 leading-none truncate">
                Welcome Back,
              </p>
              <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight truncate max-w-[100px] sm:max-w-[200px] mt-0.5 inline-flex items-center gap-1">
                <span className="truncate">{playerGreetingName}</span>
                <BadgeCheck className="w-3.5 h-3.5 text-green-700 shrink-0" />
              </p>
            </div>
          </button>

          {/* Center: Clean Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-semibold text-slate-500">
            {desktopNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'text-green-700 border-green-500'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'admin'
                    ? 'text-green-700 border-green-500'
                    : 'text-green-700 border-transparent hover:text-green-700'
                }`}
              >
                Super Admin
              </button>
            )}
          </nav>

          {/* Right: Glowing Wallet Balance + Bright Green Add Button & Bell */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                aria-label="Open Super Admin Console"
                className="md:hidden min-h-[36px] px-2 rounded-xl bg-green-50 border border-green-200 text-green-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Shield className="w-3 h-3" />
                Admin
              </button>
            )}

            <div className="flex items-center bg-slate-50 border border-green-200 rounded-xl overflow-hidden shrink-0 shadow-md shadow-green-500/12">
              <button
                type="button"
                onClick={() => {
                  setWalletMode('withdraw');
                  setActiveTab('wallet');
                }}
                aria-label={`Wallet balance ${walletCoins.toFixed(2)}`}
                className="min-h-[38px] pl-2.5 pr-2 flex items-center gap-1.5 text-xs font-mono font-bold text-slate-900 hover:bg-green-100 transition-colors cursor-pointer whitespace-nowrap tabular-nums"
              >
                <span role="img" aria-hidden="true" className="text-sm leading-none select-none shrink-0">💵</span>
                <span>{walletCoins.toFixed(2)}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setWalletMode('deposit');
                  setActiveTab('wallet');
                }}
                aria-label="Add Money via PhonePe, Google Pay, or UPI"
                title="Add Money"
                className="min-h-[38px] min-w-[34px] px-2 bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              aria-label={`Notifications (${unreadCount} unread)`}
              className={`min-h-[38px] min-w-[38px] px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'notifications'
                  ? 'bg-green-50 border-green-500 text-green-700'
                  : 'bg-slate-50 border-green-200 hover:border-green-600 text-slate-900'
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="font-mono text-[11px] font-bold text-green-700 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {!user && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="hidden sm:inline-flex min-h-[38px] px-3.5 rounded-xl neon-btn text-xs items-center transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={() => setYoutubeModalOpen(true)}
              aria-label="Watch YouTube Live"
              title="YouTube Live"
              className="hidden lg:inline-flex min-h-[38px] px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Youtube className="w-4 h-4" />
              Live
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 overflow-x-clip">
        {activeTab === 'play' && (
          <TournamentListView
            tournaments={freeFireTournaments}
            sponsors={sponsors}
            notifications={notifications}
            rewardConfig={rewardConfig}
            loading={loadingTournaments}
            registrations={registrations}
            onSelectTournament={setSelectedTournament}
            onGoSchedule={() => setActiveTab('schedule')}
            onGoMatches={() => setActiveTab('matches')}
            onGoNotifications={() => setActiveTab('notifications')}
            onGoEarn={() => setActiveTab('earn')}
            onGoRanking={() => setActiveTab('ranking')}
            onGoLegal={() => openSupportOrLegal('terms')}
            onOpenApkDownload={() => setYoutubeModalOpen(true)}
          />
        )}

        {activeTab === 'earn' && (
          <EarnView
            sponsors={sponsors}
            rewardConfig={rewardConfig}
            walletBalance={walletCoins}
            onGoPlay={() => setActiveTab('play')}
            onGoMatches={() => setActiveTab('matches')}
            onGoWallet={() => setActiveTab('wallet')}
            onGoAccount={() => setActiveTab('account')}
            onGoLegal={() => openSupportOrLegal('terms')}
          />
        )}

        {activeTab === 'ranking' && (
          <LeaderboardAndResultsView
            tournaments={freeFireTournaments}
            sponsors={sponsors}
            rewardConfig={rewardConfig}
          />
        )}

        {activeTab === 'wallet' && (
          <WalletView
            wallet={wallet}
            transactions={walletTxs}
            rewardConfig={rewardConfig}
            initialMode={walletMode}
            onOpenLegal={() => openSupportOrLegal('terms')}
            onBack={() => setActiveTab('play')}
            onGoPlay={() => setActiveTab('play')}
            onGoTournament={() => setActiveTab('schedule')}
            onGoEarn={() => setActiveTab('earn')}
            onGoAccount={() => setActiveTab('account')}
            onGoSupport={() => openSupportOrLegal('support')}
          />
        )}

        {activeTab === 'account' && (
          <ProfileView
            walletBalance={walletCoins}
            onOpenWallet={() => setActiveTab('wallet')}
            onOpenMatches={() => setActiveTab('matches')}
            onOpenSchedule={() => setActiveTab('schedule')}
            onOpenAdmin={isSuperAdmin || !user ? () => setActiveTab('admin') : undefined}
            onOpenLegalSection={openSupportOrLegal}
            onOpenApkDownload={() => setYoutubeModalOpen(true)}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            tournaments={freeFireTournaments}
            sponsors={sponsors}
            registrations={registrations}
            onSelectTournament={setSelectedTournament}
          />
        )}

        {activeTab === 'matches' && (
          <MyMatchesView
            tournaments={freeFireTournaments}
            registrations={registrations}
            onSelectTournament={setSelectedTournament}
            onGoArenas={() => setActiveTab('play')}
          />
        )}

        {activeTab === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            readIds={readNotifIds}
            onMarkAllRead={markAllNotifsRead}
            onMarkRead={markNotifRead}
          />
        )}

        {activeTab === 'support' && (
          <SupportAndLegalView
            initialSection={legalSection}
            rewardConfig={rewardConfig}
          />
        )}

        {activeTab === 'admin' && (
          <AdminPanelView
            tournaments={tournaments}
            sponsors={sponsors}
            notifications={notifications}
            rewardConfig={rewardConfig}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>
            Legend&apos;s eSports · Free Fire MAX ·{' '}
            {rewardConfig.realMoneyEnabled
              ? 'Server-Verified Wallet'
              : 'Safe Demo Wallet (Real-Money Disabled Pending Compliance)'}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-slate-500">
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className="hover:text-green-700 transition-colors cursor-pointer"
            >
              Play
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wallet')}
              className="hover:text-green-700 transition-colors cursor-pointer"
            >
              Wallet
            </button>
            <button
              type="button"
              onClick={() => openSupportOrLegal('support')}
              className="hover:text-green-700 transition-colors cursor-pointer"
            >
              Support
            </button>
            <button
              type="button"
              onClick={() => openSupportOrLegal('privacy')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => openSupportOrLegal('terms')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => setYoutubeModalOpen(true)}
              className="text-red-600 font-bold hover:text-red-700 inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Youtube className="w-4 h-4" />
              YouTube Live
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (solid opaque bg + safe-area inset avoids Android WebView jump/flicker) */}
      {activeTab !== 'wallet' && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[64px] pb-[env(safe-area-inset-bottom)] bg-white border-t border-slate-200 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] grid grid-cols-5 items-center"
        >
          {bottomNavItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors relative ${
                  active ? 'text-green-700' : 'text-slate-500 hover:text-green-700'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-green-500" />
                )}
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold tracking-tight">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <AuthModal />
      <YouTubeLiveModal
        open={youtubeModalOpen}
        onClose={() => setYoutubeModalOpen(false)}
        rewardConfig={rewardConfig}
      />
      <TournamentDetailModal
        tournament={selectedTournament}
        registration={
          selectedTournament
            ? registrations[selectedTournament.tournamentId]
            : undefined
        }
        rewardConfig={rewardConfig}
        onClose={() => setSelectedTournament(null)}
        onRegistered={() => {
          void refreshRegistrations();
        }}
        onGoProfile={() => setActiveTab('account')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <TournamentShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}

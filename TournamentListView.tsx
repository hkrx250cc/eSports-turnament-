import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Megaphone,
  PlayCircle,
  Radio,
  Trophy,
  Users,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { seedFreeToPlayArena } from '../services/esportsService';
import {
  ASSETS,
  AppRewardConfig,
  NotificationItem,
  Registration,
  Sponsorship,
  Tournament,
  formatScheduleDate,
  getTournamentArtwork,
  isPaidTournament,
} from '../types/esports';
import { ResilientImage } from './ResilientImage';

interface TournamentListViewProps {
  tournaments: Tournament[];
  sponsors: Sponsorship[];
  notifications: NotificationItem[];
  rewardConfig: AppRewardConfig;
  loading: boolean;
  registrations: Record<string, Registration>;
  onSelectTournament: (t: Tournament) => void;
  onGoSchedule: () => void;
  onGoMatches: () => void;
  onGoNotifications: () => void;
  onGoEarn: () => void;
  onGoRanking: () => void;
  onGoLegal: () => void;
  onOpenApkDownload?: () => void;
}

export function TournamentListView({
  tournaments,
  sponsors,
  notifications,
  rewardConfig,
  loading,
  registrations,
  onSelectTournament,
  onGoSchedule,
  onGoMatches,
  onGoNotifications,
  onGoEarn,
  onGoRanking,
  onGoLegal,
  onOpenApkDownload,
}: TournamentListViewProps) {
  const { user, isSuperAdmin, setAuthModalOpen } = useAuth();
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [esportsTab, setEsportsTab] = useState<'tournament' | 'solo' | 'cs_headshot'>('tournament');
  const [entryFilter, setEntryFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [seeding, setSeeding] = useState(false);

  const promoSlides = useMemo(() => {
    const activeSponsors = sponsors.filter((s) => s.isActive);
    const slides: {
      id: string;
      kicker: string;
      title: string;
      subtitle: string;
      cta: string;
      image: string;
      action: () => void;
    }[] = [
      {
        id: 'hero-main',
        kicker: 'PLAY · COMPETE · WIN',
        title: "Legend's eSports Tournament",
        subtitle: `Free Fire MAX custom rooms · Free Entry · ${rewardConfig.freeWinnerRewardProposal} Coins Winner Proposal`,
        cta: user ? 'REGISTER NOW' : 'SIGN IN NOW',
        image: '/assets/aistudio/file_00000000fa0481fab27c91e615f49ee1_9b03e9e0.png',
        action: () => {
          if (!user) setAuthModalOpen(true);
          else {
            const firstUpcoming = tournaments.find((t) => t.status === 'upcoming');
            if (firstUpcoming) onSelectTournament(firstUpcoming);
            else onGoSchedule();
          }
        },
      },
      {
        id: 'hero-ff',
        kicker: 'FULL MAP · BERMUDA',
        title: 'Bermuda, Purgatory & Kalahari',
        subtitle: 'Join with only your Game Name & UID. Room ID & Password unlock right after approval.',
        cta: 'VIEW MATCHES',
        image: ASSETS.fullMapBermuda,
        action: () => {
          setEsportsTab('tournament');
        },
      },
      {
        id: 'hero-solo',
        kicker: 'FREE FIRE MAX SOLO RUSH',
        title: 'Solo Rush & Squad Scrims',
        subtitle: 'Track kills, climb rankings, and unlock verified rewards in every match.',
        cta: 'VIEW RANKING',
        image: ASSETS.promoSoloRush,
        action: onGoRanking,
      },
    ];

    if (activeSponsors[0]) {
      slides.push({
        id: `sp-${activeSponsors[0].sponsorId}`,
        kicker: activeSponsors[0].tier,
        title: activeSponsors[0].brandName,
        subtitle: activeSponsors[0].tagline,
        cta: 'EARN PERKS',
        image: ASSETS.heroArena,
        action: onGoEarn,
      });
    }
    return slides;
  }, [
    sponsors,
    rewardConfig.freeWinnerRewardProposal,
    user,
    tournaments,
    setAuthModalOpen,
    onSelectTournament,
    onGoSchedule,
    onGoEarn,
    onGoRanking,
  ]);

  const currentSlide = promoSlides[carouselIdx % promoSlides.length];

  const myOngoing = tournaments.filter(
    (t) => registrations[t.tournamentId] && t.status === 'live'
  );
  const myUpcoming = tournaments.filter(
    (t) => registrations[t.tournamentId] && t.status === 'upcoming'
  );
  const myCompleted = tournaments.filter(
    (t) => registrations[t.tournamentId] && t.status === 'completed'
  );

  const fullMapCount = useMemo(
    () =>
      tournaments.filter(
        (t) => t.game === 'Free Fire MAX' && t.mode !== 'Solo' && t.mode !== 'CS Headshot'
      ).length,
    [tournaments]
  );
  const soloCount = useMemo(
    () => tournaments.filter((t) => t.game === 'Free Fire MAX' && t.mode === 'Solo').length,
    [tournaments]
  );
  const csCount = useMemo(
    () =>
      tournaments.filter((t) => t.game === 'Free Fire MAX' && t.mode === 'CS Headshot').length,
    [tournaments]
  );

  const filteredEsports = useMemo(() => {
    return tournaments.filter((t) => {
      if (t.game !== 'Free Fire MAX') return false;
      if (esportsTab === 'solo' && t.mode !== 'Solo') return false;
      if (esportsTab === 'cs_headshot' && t.mode !== 'CS Headshot') return false;
      if (esportsTab === 'tournament' && (t.mode === 'Solo' || t.mode === 'CS Headshot')) return false;
      const paid = isPaidTournament(t);
      if (entryFilter === 'free' && paid) return false;
      if (entryFilter === 'paid' && !paid) return false;
      return true;
    });
  }, [tournaments, esportsTab, entryFilter]);

  const latestUpdate = notifications[0];

  const handleSeed = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedFreeToPlayArena(user.uid);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Rules Click Bar matching Screen 2 */}
      <button
        type="button"
        onClick={onGoLegal}
        className="w-full neon-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3 hover:border-green-600 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Megaphone className="w-4 h-4 text-green-700 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
            Legend&apos;s eSports Tournament Rules — Click
          </span>
        </span>
        <ChevronRight className="w-4 h-4 text-green-700 shrink-0" />
      </button>

      {/* 1b. YouTube Live Stream Bar */}
      {onOpenApkDownload && (
        <div className="neon-card-strong rounded-2xl px-4 py-3 flex items-center justify-between gap-3 bg-gradient-to-r from-white via-white to-red-50 border border-red-200">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Youtube className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate flex items-center gap-1.5">
                <span>YouTube Live</span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 shrink-0 uppercase">
                  <Radio className="w-2.5 h-2.5" />
                  {rewardConfig.youtubeLiveLabel || 'LIVE'}
                </span>
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {rewardConfig.youtubeLiveUrl
                  ? 'Watch official Free Fire MAX live stream now'
                  : 'Official match highlights & live custom rooms'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenApkDownload}
            className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xs inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors shadow-sm cursor-pointer"
          >
            <Youtube className="w-4 h-4" />
            <span>Watch Live</span>
          </button>
        </div>
      )}

      {/* 2. IMPORTANT — Updates and Alerts + Featured Banner Carousel */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl p-[2px] bg-gradient-to-br from-green-400 via-lime-400 to-amber-400 shadow-[0_6px_18px_rgba(34,197,94,0.28)] shrink-0">
              <div className="w-full h-full rounded-[14px] overflow-hidden bg-slate-950">
                <ResilientImage
                  src="/assets/aistudio/file_00000000fa0481fab27c91e615f49ee1_9b03e9e0.png"
                  alt="Important Arena Icon"
                  className="w-full h-full object-cover object-center"
                  fallbackLabel="IMP"
                />
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-wide text-green-700 flex items-center gap-1.5 leading-none uppercase">
                <span>Important</span>
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[220px] sm:max-w-lg">
                {latestUpdate ? latestUpdate.title : 'Updates and Alerts'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoNotifications}
            className="min-h-[34px] px-3 rounded-xl bg-green-50 border border-green-200 hover:border-green-500 text-xs font-bold text-green-700 inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer shrink-0 transition-colors"
          >
            View All
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Stylish Bright Green & Gold Promotional Banner Carousel */}
        <div className="relative rounded-3xl overflow-hidden border-2 border-green-500 shadow-[0_10px_28px_rgba(34,197,94,0.22)] bg-slate-950">
          <div className="relative h-56 sm:h-72 lg:h-80">
            <ResilientImage
              src={currentSlide.image}
              alt={currentSlide.title}
              className="w-full h-full object-cover object-center"
              fallbackLabel="Legend's eSports"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/15" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

            <div className="absolute inset-0 p-4 sm:p-8 flex flex-col justify-end sm:justify-center max-w-xl space-y-2">
              <p className="inline-flex items-center self-start px-2.5 py-0.5 rounded-lg bg-black/60 border border-green-400/60 text-[10px] sm:text-[11px] font-bold tracking-[0.18em] text-green-300 uppercase">
                {currentSlide.kicker}
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-[1.02] drop-shadow"
                style={{ textWrap: 'balance' }}
              >
                {currentSlide.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed line-clamp-2 drop-shadow-sm">
                {currentSlide.subtitle}
              </p>
              <div className="pt-1 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={currentSlide.action}
                  className="min-h-[42px] px-5 rounded-xl neon-btn text-xs uppercase tracking-wide inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  {currentSlide.cta}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setCarouselIdx((prev) => (prev - 1 + promoSlides.length) % promoSlides.length)
              }
              aria-label="Previous banner"
              className="hidden sm:flex absolute right-14 bottom-4 w-9 h-9 rounded-xl bg-black/65 border border-green-400/70 hover:bg-green-600 hover:text-white text-white items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCarouselIdx((prev) => (prev + 1) % promoSlides.length)}
              aria-label="Next banner"
              className="hidden sm:flex absolute right-3 bottom-4 w-9 h-9 rounded-xl bg-black/65 border border-green-400/70 hover:bg-green-600 hover:text-white text-white items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Carousel dots */}
        <div className="flex items-center justify-center gap-2">
          {promoSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => setCarouselIdx(idx)}
              className={`h-2 rounded-full transition-colors cursor-pointer ${
                carouselIdx === idx ? 'w-6 bg-green-500' : 'w-2 bg-zinc-400 hover:bg-zinc-600'
              }`}
            />
          ))}
        </div>
      </section>

      {/* 3. MY MATCHES — 3 Glowing Neon-Green Journey Cards */}
      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-wide text-green-700 flex items-center gap-1.5 leading-none uppercase">
              <span>My Matches</span>
              <CheckCircle2 className="w-4 h-4 text-green-700" />
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Your Tournaments Journey</p>
          </div>
          <button
            type="button"
            onClick={onGoMatches}
            className="text-xs font-semibold text-slate-900 hover:text-green-700 inline-flex items-center gap-0.5 whitespace-nowrap cursor-pointer"
          >
            View All
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <button
            type="button"
            onClick={onGoMatches}
            className="neon-card-strong rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center gap-2 text-center hover:border-green-600 transition-colors cursor-pointer min-w-0"
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center shrink-0">
              <PlayCircle className="w-6 h-6 text-green-700" />
            </div>
            <span className="font-display text-sm sm:text-lg font-bold text-slate-900 leading-none truncate max-w-full">
              Ongoing
            </span>
            <span className="font-mono text-[11px] font-bold text-green-700 tabular-nums">
              {myOngoing.length} Match
            </span>
          </button>

          <button
            type="button"
            onClick={onGoMatches}
            className="neon-card-strong rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center gap-2 text-center hover:border-green-600 transition-colors cursor-pointer min-w-0"
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-green-700" />
            </div>
            <span className="font-display text-sm sm:text-lg font-bold text-slate-900 leading-none truncate max-w-full">
              Upcoming
            </span>
            <span className="font-mono text-[11px] font-bold text-green-700 tabular-nums">
              {myUpcoming.length} Match
            </span>
          </button>

          <button
            type="button"
            onClick={onGoMatches}
            className="neon-card-strong rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center gap-2 text-center hover:border-green-600 transition-colors cursor-pointer min-w-0"
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-green-700" />
            </div>
            <span className="font-display text-sm sm:text-lg font-bold text-slate-900 leading-none truncate max-w-full">
              Completed
            </span>
            <span className="font-mono text-[11px] font-bold text-green-700 tabular-nums">
              {myCompleted.length} Match
            </span>
          </button>
        </div>
      </section>

      {/* 4. ESPORTS GAME — TOURNAMENT > & SOLO > Buttons + Horizontal Match Cards (Screens 2 & 3) */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-wide text-green-700 flex items-center gap-1.5 leading-none uppercase">
              <span>Esports Game</span>
              <CheckCircle2 className="w-4 h-4 text-green-700" />
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Big Winning For All</p>
          </div>

          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-green-50 border border-green-200 text-green-700">
            Free Fire MAX
          </span>
        </div>

        {/* Side-by-Side Big Box Esports Game Mode Cards: Full Map, Solo Rush & CS Headshot */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setEsportsTab('tournament')}
            className={`group rounded-2xl sm:rounded-3xl overflow-hidden text-left transition-colors cursor-pointer bg-white min-w-0 ${
              esportsTab === 'tournament'
                ? 'border-2 border-green-500 shadow-[0_8px_22px_rgba(34,197,94,0.22)]'
                : 'border border-slate-200 hover:border-green-400 shadow-[0_4px_14px_rgba(15,23,42,0.06)]'
            }`}
          >
            <div className="relative h-28 sm:h-40 w-full overflow-hidden bg-slate-900">
              <ResilientImage
                src={ASSETS.fullMapBermuda}
                alt="Full Map Bermuda"
                className="w-full h-full object-cover object-center"
                fallbackLabel="FM"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <span
                className={`absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[8px] sm:text-[10px] font-extrabold uppercase tracking-wider ${
                  esportsTab === 'tournament'
                    ? 'bg-green-500 text-white'
                    : 'bg-black/70 text-green-300 border border-green-400/50'
                }`}
              >
                {esportsTab === 'tournament' ? 'Active' : 'BR'}
              </span>
              <span className="hidden sm:inline-block absolute top-2.5 right-2.5 px-2 py-1 rounded-lg bg-black/65 text-amber-300 font-mono text-[10px] font-bold">
                {fullMapCount} Match{fullMapCount === 1 ? '' : 'es'}
              </span>
              <div className="absolute bottom-1.5 left-2 right-2 sm:bottom-2.5 sm:left-3 sm:right-3">
                <p className="font-display text-sm sm:text-2xl font-extrabold text-white leading-tight drop-shadow truncate">
                  Full Map
                </p>
                <p className="hidden sm:block text-[11px] font-semibold text-green-300 mt-0.5 truncate">
                  Bermuda · Purgatory · Kalahari
                </p>
              </div>
            </div>
            <div className="px-2 py-1.5 sm:px-3.5 sm:py-2.5 flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-xs font-bold text-slate-700 truncate">
                <span className="sm:hidden">{fullMapCount} Match</span>
                <span className="hidden sm:inline">Squad &amp; Duo Rooms</span>
              </span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-700 shrink-0" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setEsportsTab('solo')}
            className={`group rounded-2xl sm:rounded-3xl overflow-hidden text-left transition-colors cursor-pointer bg-white min-w-0 ${
              esportsTab === 'solo'
                ? 'border-2 border-green-500 shadow-[0_8px_22px_rgba(34,197,94,0.22)]'
                : 'border border-slate-200 hover:border-green-400 shadow-[0_4px_14px_rgba(15,23,42,0.06)]'
            }`}
          >
            <div className="relative h-28 sm:h-40 w-full overflow-hidden bg-slate-900">
              <ResilientImage
                src={ASSETS.promoSoloRush}
                alt="Solo Rush Bermuda"
                className="w-full h-full object-cover object-top"
                fallbackLabel="SOLO"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <span
                className={`absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[8px] sm:text-[10px] font-extrabold uppercase tracking-wider ${
                  esportsTab === 'solo'
                    ? 'bg-green-500 text-white'
                    : 'bg-black/70 text-green-300 border border-green-400/50'
                }`}
              >
                {esportsTab === 'solo' ? 'Active' : 'Solo'}
              </span>
              <span className="hidden sm:inline-block absolute top-2.5 right-2.5 px-2 py-1 rounded-lg bg-black/65 text-amber-300 font-mono text-[10px] font-bold">
                {soloCount} Match{soloCount === 1 ? '' : 'es'}
              </span>
              <div className="absolute bottom-1.5 left-2 right-2 sm:bottom-2.5 sm:left-3 sm:right-3">
                <p className="font-display text-sm sm:text-2xl font-extrabold text-white leading-tight drop-shadow truncate">
                  Solo Rush
                </p>
                <p className="hidden sm:block text-[11px] font-semibold text-green-300 mt-0.5 truncate">
                  Classic Solo · High Kill Rewards
                </p>
              </div>
            </div>
            <div className="px-2 py-1.5 sm:px-3.5 sm:py-2.5 flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-xs font-bold text-slate-700 truncate">
                <span className="sm:hidden">{soloCount} Match</span>
                <span className="hidden sm:inline">1 Player Per Slot</span>
              </span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-700 shrink-0" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setEsportsTab('cs_headshot')}
            className={`group rounded-2xl sm:rounded-3xl overflow-hidden text-left transition-colors cursor-pointer bg-white min-w-0 ${
              esportsTab === 'cs_headshot'
                ? 'border-2 border-green-500 shadow-[0_8px_22px_rgba(34,197,94,0.22)]'
                : 'border border-slate-200 hover:border-green-400 shadow-[0_4px_14px_rgba(15,23,42,0.06)]'
            }`}
          >
            <div className="relative h-28 sm:h-40 w-full overflow-hidden bg-slate-900">
              <ResilientImage
                src={ASSETS.csHeadshot}
                alt="CS Headshot"
                className="w-full h-full object-cover object-top"
                fallbackLabel="CS"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <span
                className={`absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[8px] sm:text-[10px] font-extrabold uppercase tracking-wider ${
                  esportsTab === 'cs_headshot'
                    ? 'bg-green-500 text-white'
                    : 'bg-black/70 text-green-300 border border-green-400/50'
                }`}
              >
                {esportsTab === 'cs_headshot' ? 'Active' : 'CS'}
              </span>
              <span className="hidden sm:inline-block absolute top-2.5 right-2.5 px-2 py-1 rounded-lg bg-black/65 text-amber-300 font-mono text-[10px] font-bold">
                {csCount} Match{csCount === 1 ? '' : 'es'}
              </span>
              <div className="absolute bottom-1.5 left-2 right-2 sm:bottom-2.5 sm:left-3 sm:right-3">
                <p className="font-display text-sm sm:text-2xl font-extrabold text-white leading-tight drop-shadow truncate">
                  CS Headshot
                </p>
                <p className="hidden sm:block text-[11px] font-semibold text-green-300 mt-0.5 truncate">
                  Headshot Only · Fast Rounds
                </p>
              </div>
            </div>
            <div className="px-2 py-1.5 sm:px-3.5 sm:py-2.5 flex items-center justify-between gap-1">
              <span className="text-[10px] sm:text-xs font-bold text-slate-700 truncate">
                <span className="sm:hidden">{csCount} Match</span>
                <span className="hidden sm:inline">Clash Squad Custom</span>
              </span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-700 shrink-0" />
            </div>
          </button>
        </div>

        {/* Side-by-side TOURNAMENT, SOLO, and CS HEADSHOT Buttons */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setEsportsTab('tournament')}
            className={`min-h-[46px] px-1.5 sm:px-4 rounded-xl font-display text-xs sm:text-lg font-extrabold tracking-wide uppercase flex items-center justify-center gap-1 transition-colors cursor-pointer min-w-0 ${
              esportsTab === 'tournament'
                ? 'neon-btn'
                : 'neon-card text-slate-900 hover:border-green-600'
            }`}
          >
            <span className="truncate">Tournament</span>
            <ChevronRight className="w-4 h-4 hidden sm:inline shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => setEsportsTab('solo')}
            className={`min-h-[46px] px-1.5 sm:px-4 rounded-xl font-display text-xs sm:text-lg font-extrabold tracking-wide uppercase flex items-center justify-center gap-1 transition-colors cursor-pointer min-w-0 ${
              esportsTab === 'solo'
                ? 'neon-btn'
                : 'neon-card text-slate-900 hover:border-green-600'
            }`}
          >
            <span className="truncate">Solo</span>
            <ChevronRight className="w-4 h-4 hidden sm:inline shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => setEsportsTab('cs_headshot')}
            className={`min-h-[46px] px-1.5 sm:px-4 rounded-xl font-display text-xs sm:text-lg font-extrabold tracking-wide uppercase flex items-center justify-center gap-1 transition-colors cursor-pointer min-w-0 ${
              esportsTab === 'cs_headshot'
                ? 'neon-btn'
                : 'neon-card text-slate-900 hover:border-green-600'
            }`}
          >
            <span className="truncate">CS Headshot</span>
            <ChevronRight className="w-4 h-4 hidden sm:inline shrink-0" />
          </button>
        </div>

        {/* All / Free / Paid Entry Filter */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setEntryFilter('all')}
            className={`min-h-[38px] px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              entryFilter === 'all'
                ? 'bg-green-500 border-green-500 text-white'
                : 'bg-white border-slate-200 text-slate-900 hover:border-green-600'
            }`}
          >
            All Matches
          </button>
          <button
            type="button"
            onClick={() => setEntryFilter('free')}
            className={`min-h-[38px] px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              entryFilter === 'free'
                ? 'bg-green-500 border-green-500 text-white'
                : 'bg-white border-slate-200 text-green-700 hover:border-green-600'
            }`}
          >
            Free Entry
          </button>
          <button
            type="button"
            onClick={() => setEntryFilter('paid')}
            className={`min-h-[38px] px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              entryFilter === 'paid'
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-white border-amber-200 text-amber-800 hover:border-amber-500'
            }`}
          >
            💵 Paid Entry
          </button>
        </div>

        {/* Match List Cards matching Screen 3 */}
        {loading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 sm:h-80 rounded-2xl sm:rounded-3xl neon-card"
              />
            ))}
          </div>
        ) : filteredEsports.length === 0 ? (
          <div className="neon-card rounded-2xl p-8 text-center space-y-4">
            <Trophy className="w-9 h-9 text-green-700 mx-auto" />
            <div className="space-y-1">
              <h3 className="font-display text-2xl font-bold text-slate-900">
                {tournaments.length === 0
                  ? 'No Matches Published Yet'
                  : `No ${
                      esportsTab === 'solo'
                        ? 'Solo'
                        : esportsTab === 'cs_headshot'
                        ? 'CS Headshot'
                        : 'Tournament'
                    } Matches Found`}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                {tournaments.length === 0
                  ? isSuperAdmin
                    ? 'Create a tournament in Super Admin or publish starter matches below.'
                    : 'New Free Fire MAX rooms will appear here soon.'
                  : 'Switch tabs to see available matches.'}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              {tournaments.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (entryFilter !== 'all') {
                      setEntryFilter('all');
                    } else {
                      setEsportsTab(esportsTab === 'solo' ? 'tournament' : 'solo');
                    }
                  }}
                  className="min-h-[42px] px-4 rounded-xl neon-card hover:border-green-600 text-xs font-bold text-green-700 cursor-pointer"
                >
                  {entryFilter !== 'all'
                    ? 'Show All Matches'
                    : `Show ${esportsTab === 'solo' ? 'Tournament' : 'Solo'} Matches`}
                </button>
              )}
              {tournaments.length === 0 && isSuperAdmin && (
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="min-h-[44px] px-5 rounded-xl neon-btn text-xs cursor-pointer disabled:opacity-60"
                >
                  {seeding ? 'Publishing Arena...' : 'Publish Starter Matches & Sponsors'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {filteredEsports.map((t) => {
              const reg = registrations[t.tournamentId];
              const isFull = t.joinedCount >= t.maxSlots;
              const fillPct = t.maxSlots > 0 ? Math.min(100, Math.round((t.joinedCount / t.maxSlots) * 100)) : 0;
              const paid = isPaidTournament(t);
              const entryFee = paid ? t.entryFee ?? rewardConfig.paidEntryProposal : 0;
              const winnerPrize = t.winnerPrize ?? rewardConfig.freeWinnerRewardProposal;
              const perKill = t.perKillReward ?? 0;
              return (
                <article
                  key={t.tournamentId}
                  onClick={() => onSelectTournament(t)}
                  className={`rounded-2xl sm:rounded-3xl overflow-hidden bg-white transition-colors cursor-pointer flex flex-col min-w-0 ${
                    paid
                      ? 'border-2 border-amber-300 hover:border-amber-500 shadow-[0_6px_18px_rgba(245,158,11,0.12)]'
                      : 'border-2 border-green-200 hover:border-green-500 shadow-[0_6px_18px_rgba(34,197,94,0.12)]'
                  }`}
                >
                  {/* Full-Width Tournament Banner */}
                  <div className="relative h-28 sm:h-48 w-full overflow-hidden bg-slate-900">
                    <ResilientImage
                      src={getTournamentArtwork(t)}
                      alt={t.title}
                      className="w-full h-full object-cover object-top"
                      fallbackLabel={t.map}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/20" />
                    <span
                      className={`absolute top-2 left-2 sm:top-3 sm:left-3 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg text-[8px] sm:text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${
                        paid ? 'bg-amber-500 text-white' : 'bg-green-500 text-white'
                      }`}
                    >
                      {paid ? 'PAID' : 'FREE'}
                    </span>
                    <span className="absolute top-2 right-2 sm:top-3 sm:right-3 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg bg-black/70 border border-white/20 text-[8px] sm:text-[10px] font-bold uppercase tracking-wide text-white capitalize">
                      {t.status}
                    </span>
                    <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 flex items-end justify-between gap-1">
                      <span className="px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-md sm:rounded-lg bg-black/70 border border-green-400/50 text-[9px] sm:text-[11px] font-bold text-green-300 uppercase tracking-wide truncate max-w-full">
                        {t.mode} · {t.map}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-2.5 sm:p-4 flex-1 flex flex-col gap-2 sm:gap-3 min-w-0">
                    <div className="space-y-0.5 sm:space-y-1 min-w-0">
                      <h3 className="font-display text-base sm:text-2xl font-extrabold text-slate-900 leading-tight line-clamp-2">
                        {t.title}
                      </h3>
                      <p className="text-[10px] sm:text-xs font-medium text-slate-500 flex items-center gap-1 min-w-0">
                        <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-600 shrink-0" />
                        <span className="truncate">{formatScheduleDate(t.scheduledAt)}</span>
                      </p>
                    </div>

                    {/* Prize & Entry Spec Boxes */}
                    <div className={`grid gap-1.5 sm:gap-2 ${perKill > 0 ? 'grid-cols-3 sm:grid-cols-3' : 'grid-cols-2'}`}>
                      <div className="rounded-lg sm:rounded-xl bg-slate-50 border border-slate-200 p-1.5 sm:p-2.5 text-center min-w-0">
                        <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide text-slate-500 truncate">
                          Entry
                        </p>
                        <p
                          className={`font-mono text-[11px] sm:text-sm font-extrabold tabular-nums mt-0.5 truncate ${
                            paid ? 'text-amber-700' : 'text-green-700'
                          }`}
                        >
                          {paid ? `₹${entryFee}` : 'FREE'}
                        </p>
                      </div>
                      <div className="rounded-lg sm:rounded-xl bg-amber-50 border border-amber-200 p-1.5 sm:p-2.5 text-center min-w-0">
                        <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide text-amber-800 truncate">
                          Win
                        </p>
                        <p className="font-mono text-[11px] sm:text-sm font-extrabold text-amber-700 tabular-nums mt-0.5 truncate">
                          {winnerPrize}
                        </p>
                      </div>
                      {perKill > 0 && (
                        <div className="rounded-lg sm:rounded-xl bg-green-50 border border-green-200 p-1.5 sm:p-2.5 text-center min-w-0">
                          <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wide text-green-800 truncate">
                            Kill
                          </p>
                          <p className="font-mono text-[11px] sm:text-sm font-extrabold text-green-700 tabular-nums mt-0.5 truncate">
                            {perKill}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Slots Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono tabular-nums gap-1">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-800 truncate">
                          <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-600 shrink-0" />
                          {t.joinedCount}/{t.maxSlots}
                        </span>
                        <span className="font-bold text-green-700 shrink-0">
                          {Math.max(0, t.maxSlots - t.joinedCount)} Left
                        </span>
                      </div>
                      <div className="h-2 sm:h-2.5 w-full rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            paid ? 'bg-amber-500' : 'bg-green-500'
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Full-Width Action Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTournament(t);
                      }}
                      className={`mt-auto w-full min-h-[38px] sm:min-h-[46px] px-2 sm:px-4 rounded-xl text-[11px] sm:text-sm uppercase tracking-wide inline-flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                        reg?.status === 'approved'
                          ? 'bg-green-50 border-2 border-green-500 text-green-700 font-extrabold hover:bg-green-100'
                          : reg
                          ? 'bg-amber-50 border-2 border-amber-300 text-amber-800 font-extrabold'
                          : t.status === 'upcoming' && !isFull
                          ? paid
                            ? 'bg-amber-500 hover:bg-amber-600 text-white font-extrabold'
                            : 'bg-green-500 hover:bg-green-600 text-white font-extrabold shadow-sm shadow-green-500/25'
                          : 'bg-slate-100 border border-slate-200 text-slate-800 font-bold'
                      }`}
                    >
                      <span className="truncate">
                        {reg?.status === 'approved'
                          ? 'Room ID'
                          : reg
                          ? 'Pending'
                          : t.status === 'upcoming' && !isFull
                          ? paid
                            ? `Join ₹${entryFee}`
                            : 'Join Free'
                          : 'View'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

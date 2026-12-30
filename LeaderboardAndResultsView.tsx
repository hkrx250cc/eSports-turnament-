import { useEffect, useMemo, useState } from 'react';
import { Award, BadgeCheck, Medal, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchTournamentResults,
  subscribeLeaderboard,
} from '../services/esportsService';
import {
  ASSETS,
  AppRewardConfig,
  MatchResult,
  PublicProfile,
  Sponsorship,
  Tournament,
  formatScheduleDate,
} from '../types/esports';
import { ResilientImage } from './ResilientImage';
import { SponsorBanner } from './SponsorBanner';

interface LeaderboardAndResultsViewProps {
  tournaments: Tournament[];
  sponsors: Sponsorship[];
  rewardConfig: AppRewardConfig;
}

export function LeaderboardAndResultsView({
  tournaments,
  sponsors,
  rewardConfig,
}: LeaderboardAndResultsViewProps) {
  const { user, publicProfile } = useAuth();
  const [subTab, setSubTab] = useState<'points' | 'kills' | 'results'>('points');
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(true);

  const completedTournaments = tournaments.filter((t) => t.status === 'completed');
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>('');
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [loadingResults, setLoadingResults] = useState(false);

  useEffect(() => {
    const unsub = subscribeLeaderboard((data) => {
      setProfiles(data);
      setLoadingBoard(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!selectedTournamentId && completedTournaments.length > 0) {
      setSelectedTournamentId(completedTournaments[0].tournamentId);
    }
  }, [completedTournaments, selectedTournamentId]);

  useEffect(() => {
    if (!selectedTournamentId) {
      setMatchResults([]);
      return;
    }
    setLoadingResults(true);
    fetchTournamentResults(selectedTournamentId)
      .then(setMatchResults)
      .finally(() => setLoadingResults(false));
  }, [selectedTournamentId]);

  const rankedProfiles = useMemo(() => {
    return [...profiles].sort((a, b) =>
      subTab === 'kills'
        ? b.totalKills - a.totalKills || b.totalPoints - a.totalPoints
        : b.totalPoints - a.totalPoints || b.wins - a.wins
    );
  }, [profiles, subTab]);

  const myIndex = user ? rankedProfiles.findIndex((p) => p.uid === user.uid) : -1;
  const myRank = myIndex >= 0 ? myIndex + 1 : null;
  const myScore =
    myIndex >= 0
      ? subTab === 'kills'
        ? rankedProfiles[myIndex].totalKills
        : rankedProfiles[myIndex].totalPoints
      : publicProfile
      ? subTab === 'kills'
        ? publicProfile.totalKills
        : publicProfile.totalPoints
      : 0;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="text-center space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-wide">
          Leaderboard
        </h1>
        <p className="text-xs text-slate-500">
          Real Season Rankings · Free Fire MAX
        </p>
      </div>

      {/* Screen 5 Segmented Tab Bar */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl neon-card">
        <button
          type="button"
          onClick={() => setSubTab('points')}
          className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'points' ? 'neon-btn' : 'text-slate-800 hover:text-green-700'
          }`}
        >
          Top Earners
        </button>
        <button
          type="button"
          onClick={() => setSubTab('kills')}
          className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'kills' ? 'neon-btn' : 'text-slate-800 hover:text-green-700'
          }`}
        >
          Top Kills
        </button>
        <button
          type="button"
          onClick={() => setSubTab('results')}
          className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'results' ? 'neon-btn' : 'text-slate-800 hover:text-green-700'
          }`}
        >
          Results
        </button>
      </div>

      {subTab !== 'results' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-end text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-green-50 border border-green-200 text-green-700">
              Free Fire MAX
            </span>
          </div>

          {loadingBoard ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 rounded-2xl neon-card" />
              ))}
            </div>
          ) : rankedProfiles.length === 0 ? (
            <div className="neon-card rounded-2xl p-8 text-center space-y-2">
              <Trophy className="w-9 h-9 text-green-700 mx-auto" />
              <p className="font-display text-xl font-bold text-slate-900">No Rankings Yet</p>
              <p className="text-xs text-slate-500">
                Play matches and save your player profile to appear on the leaderboard.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {rankedProfiles.map((player, idx) => {
                const rank = idx + 1;
                const isTop1 = rank === 1;
                const isTop2 = rank === 2;
                const isTop3 = rank === 3;
                const score = subTab === 'kills' ? player.totalKills : player.totalPoints;

                return (
                  <div
                    key={player.uid}
                    className={`rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
                      isTop1
                        ? 'bg-gradient-to-r from-amber-50 via-[#F0FDF4] to-amber-50 border-2 border-amber-300 shadow-md shadow-amber-500/20'
                        : isTop2
                        ? 'bg-gradient-to-r from-green-50 via-white to-amber-50 border border-slate-200'
                        : isTop3
                        ? 'bg-gradient-to-r from-amber-50 via-white to-amber-50 border border-orange-400/55'
                        : 'neon-card'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 flex items-center justify-center shrink-0">
                        {isTop1 ? (
                          <Medal className="w-6 h-6 text-amber-700" />
                        ) : isTop2 ? (
                          <Medal className="w-6 h-6 text-slate-600" />
                        ) : isTop3 ? (
                          <Medal className="w-6 h-6 text-orange-600" />
                        ) : (
                          <span className="font-mono text-sm font-bold text-slate-500 tabular-nums">
                            {rank}
                          </span>
                        )}
                      </div>

                      <div
                        className={`w-10 h-10 rounded-full overflow-hidden shrink-0 border-2 ${
                          isTop1
                            ? 'border-amber-400'
                            : isTop2
                            ? 'border-slate-300'
                            : isTop3
                            ? 'border-orange-400'
                            : 'border-green-200'
                        }`}
                      >
                        <ResilientImage
                          src={ASSETS.playerAvatar}
                          alt={player.ign}
                          className="w-full h-full object-cover"
                          fallbackLabel={player.ign.slice(0, 2).toUpperCase()}
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1">
                          <span className="truncate">{player.ign}</span>
                          {isTop1 && <BadgeCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {player.preferredGame} · {player.wins} Wins · {player.matchesPlayed} Matches
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono text-base sm:text-lg font-extrabold tabular-nums ${
                          isTop1 ? 'text-amber-700' : 'text-green-700'
                        }`}
                      >
                        {score.toLocaleString()}
                      </p>
                      <p className="text-[10px] text-slate-500 uppercase">
                        {subTab === 'kills' ? 'Kills' : 'Points'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Screen 5 Glowing Bottom Your Rank Bar */}
          <div className="neon-card-strong rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-50 border border-green-500 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-green-700" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">Your Rank</p>
                <p className="font-display text-2xl font-extrabold text-green-700 leading-none">
                  {myRank ? `#${myRank}` : user ? 'Unranked' : 'Sign In'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-lg font-extrabold text-amber-700 tabular-nums">
              <span role="img" aria-hidden="true" className="text-xl leading-none select-none">💵</span>
              <span>{myScore.toLocaleString()}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {completedTournaments.length === 0 ? (
            <div className="neon-card rounded-2xl p-8 text-center space-y-2">
              <Award className="w-9 h-9 text-green-700 mx-auto" />
              <p className="font-display text-xl font-bold text-slate-900">No Completed Matches</p>
              <p className="text-xs text-slate-500">
                Official match scoreboards appear here once completed.
              </p>
            </div>
          ) : (
            <>
              <select
                value={selectedTournamentId}
                onChange={(e) => setSelectedTournamentId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-green-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
              >
                {completedTournaments.map((t) => (
                  <option key={t.tournamentId} value={t.tournamentId}>
                    {t.title} — {formatScheduleDate(t.scheduledAt)}
                  </option>
                ))}
              </select>

              {loadingResults ? (
                <div className="h-32 rounded-2xl neon-card" />
              ) : matchResults.length === 0 ? (
                <div className="neon-card rounded-2xl p-6 text-center text-xs text-slate-500">
                  Results not published yet for this match.
                </div>
              ) : (
                <div className="neon-card rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-3 px-4">Rank</th>
                          <th className="py-3 px-3">Player</th>
                          <th className="py-3 px-3 text-right">Kills</th>
                          <th className="py-3 px-3 text-right">Points</th>
                          <th className="py-3 px-4 text-right">Award</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {matchResults.map((r) => (
                          <tr key={r.resultId}>
                            <td className="py-3 px-4 font-mono font-bold text-amber-700">
                              #{r.placement}
                            </td>
                            <td className="py-3 px-3 text-slate-900 font-semibold">{r.playerIgn}</td>
                            <td className="py-3 px-3 text-right font-mono text-slate-800">
                              {r.kills}
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-green-700 font-bold">
                              {r.totalPoints}
                            </td>
                            <td className="py-3 px-4 text-right text-amber-700">
                              {r.sponsorAward || `${rewardConfig.freeWinnerRewardProposal} Coins`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <SponsorBanner sponsors={sponsors} placement="leaderboard_partner" />
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  LifeBuoy,
  Lock,
  Scale,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  submitSupportTicket,
  subscribeUserSupportTickets,
} from '../services/esportsService';
import {
  AppRewardConfig,
  SupportCategory,
  SupportTicket,
  VALIDATION_LIMITS,
  formatTimestamp,
} from '../types/esports';

export type SupportLegalSection = 'support' | 'privacy' | 'terms';

interface SupportAndLegalViewProps {
  initialSection?: SupportLegalSection;
  rewardConfig: AppRewardConfig;
}

export function SupportAndLegalView({
  initialSection = 'support',
  rewardConfig,
}: SupportAndLegalViewProps) {
  const { user, profile, setAuthModalOpen } = useAuth();
  const [section, setSection] = useState<SupportLegalSection>(initialSection);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [category, setCategory] = useState<SupportCategory>('Room Issue');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setTickets([]);
      return;
    }
    const unsub = subscribeUserSupportTickets(user.uid, setTickets);
    return () => unsub();
  }, [user]);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setFeedback(null);
    setSubmitting(true);
    try {
      await submitSupportTicket({
        userId: user.uid,
        userIgn: profile?.ign || user.displayName || 'Player',
        userEmail: user.email || '',
        category,
        subject,
        message,
      });
      setSubject('');
      setMessage('');
      setFeedback({
        type: 'ok',
        text: 'Support ticket submitted. The Legend’s eSports Super Admin will respond shortly.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit support ticket.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-slate-900">
            Player Support, Privacy &amp; Terms
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Submit room or kill disputes, inspect data privacy standards, and review compliance terms for Legend&apos;s eSports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit shrink-0">
          {(
            [
              ['support', 'Support Desk', LifeBuoy],
              ['privacy', 'Privacy Policy', ShieldCheck],
              ['terms', 'Terms of Service', Scale],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                section === key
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

      {section === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSubmitTicket}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
          >
            <h3 className="font-display text-2xl font-bold text-slate-900 border-b border-slate-200 pb-3">
              Submit Support Ticket
            </h3>

            {!user ? (
              <div className="space-y-3 py-4">
                <p className="text-sm text-slate-800">
                  Sign in with your Legend&apos;s eSports account to submit and track support tickets.
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm cursor-pointer"
                >
                  Sign In to Submit Ticket
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Issue Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SupportCategory)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                  >
                    <option value="Room Issue">Room Issue</option>
                    <option value="Kill & Result Dispute">Kill &amp; Result Dispute</option>
                    <option value="Account & IGN">Account &amp; IGN</option>
                    <option value="Sponsorship">Sponsorship</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">Subject *</label>
                  <input
                    type="text"
                    required
                    minLength={VALIDATION_LIMITS.subjectMin}
                    maxLength={VALIDATION_LIMITS.subjectMax}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Kill count correction for Bermuda Cup"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-500 mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    minLength={VALIDATION_LIMITS.ticketMsgMin}
                    maxLength={VALIDATION_LIMITS.ticketMsgMax}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Include tournament name, IGN, and screenshot or replay details..."
                    className="w-full p-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-green-500"
                  />
                </div>

                {feedback && (
                  <div
                    className={`p-3 rounded-xl text-xs border flex items-center gap-2 ${
                      feedback.type === 'ok'
                        ? 'bg-green-50 border-slate-200 text-green-700'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {feedback.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-green-500 to-amber-500 hover:from-green-600 hover:to-amber-600 text-white font-extrabold font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending Ticket...' : 'Send Support Ticket'}
                </button>
              </>
            )}
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-2xl font-bold text-slate-900 border-b border-slate-200 pb-3">
              My Support Tickets
            </h3>

            {!user ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Sign in to view your support history and Super Admin responses.
              </p>
            ) : tickets.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No support tickets submitted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {tickets.map((t) => (
                  <div
                    key={t.ticketId}
                    className="p-4 rounded-xl bg-white border border-slate-200 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-green-700 font-semibold">
                        {t.category} · {formatTimestamp(t.createdAt)}
                      </span>
                      <span
                        className={`font-semibold capitalize ${
                          t.status === 'resolved'
                            ? 'text-green-700'
                            : t.status === 'in_review'
                            ? 'text-slate-800'
                            : 'text-amber-700'
                        }`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h4 className="font-semibold text-slate-900">{t.subject}</h4>
                    <p className="text-xs text-slate-800 leading-relaxed">{t.message}</p>
                    {t.adminReply && (
                      <div className="mt-2 p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-800">
                        <strong className="text-green-700">Super Admin Reply:</strong>{' '}
                        {t.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'privacy' && (
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-slate-800 leading-relaxed">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
            <FileText className="w-5 h-5 text-green-700" />
            <h3 className="font-display text-2xl font-bold text-slate-900">
              Legend&apos;s eSports Privacy Policy
            </h3>
          </div>

          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">1. Data We Collect &amp; Isolation</h4>
            <p>
              Legend&apos;s eSports collects your email address, display name, In-Game Name (IGN), Free Fire MAX UID, optional squad name, and optional private contact details via Firebase Authentication and Cloud Firestore. Private profile fields (email and contact phone) are isolated in restricted user documents readable only by you and the verified owner Super Admin.
            </p>
          </section>

          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">2. Public Leaderboards &amp; Match History</h4>
            <p>
              Only non-sensitive competitive statistics—your IGN, squad name, preferred title, matches played, wins, verified kills, and season leaderboard points—are published to public leaderboards and tournament scoreboards.
            </p>
          </section>

          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">3. UPI ID Wallet, Sponsorships &amp; AdMob</h4>
            <p>
              To support tournaments and payouts, Legend&apos;s eSports displays sponsor partner banners, Android AdMob ad slots, and stores your linked UPI ID and UTR verification references strictly within isolated owner-readable wallet documents in Cloud Firestore.
            </p>
          </section>

          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">4. Account Rights &amp; Support</h4>
            <p>
              You may update your player IGN and game IDs anytime from the Account tab or contact the owner Super Admin through the Support Desk for account inquiries or dispute resolution.
            </p>
          </section>
        </article>
      )}

      {section === 'terms' && (
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 text-sm text-slate-800 leading-relaxed">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
            <Scale className="w-5 h-5 text-green-700" />
            <h3 className="font-display text-2xl font-bold text-slate-900">
              Legend&apos;s eSports Terms of Service
            </h3>
          </div>

          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">1. Free-to-Play Operation &amp; Non-Cash Rewards</h4>
            <p>
              Legend&apos;s eSports currently operates strictly on a free-to-play basis for Free Fire MAX custom rooms. Free tournaments carry a proposed non-cash recognition reward ({rewardConfig.freeWinnerRewardProposal} Legend Coins / ₹{rewardConfig.freeWinnerRewardProposal} proposed equivalent), subject to match completion, anti-cheat verification, and owner Super Admin approval.
            </p>
          </section>

          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">2. UPI Deposit / Withdrawal Verification &amp; Paid Bracket Lock</h4>
            <div className="p-4 rounded-xl bg-white border border-amber-200 flex items-start gap-3">
              <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-800">
                {rewardConfig.legalLockReason} Player wallet UPI deposits (via UTR verification) and UPI ID withdrawals are active under Super Admin verification. Proposed paid bracket rates (₹{rewardConfig.paidEntryProposal} entry fee, ₹{rewardConfig.paidPerKillProposal} per verified kill, and ₹{rewardConfig.paidWinnerBonusProposal} winner bonus) remain locked until regulatory approvals are completed.
              </p>
            </div>
          </section>

          <section className="space-y-2">
            <h4 className="font-semibold text-slate-900">3. Fair Play, Room Confidentiality &amp; Winner Verification</h4>
            <p>
              Approved participants must keep Room IDs and Passwords confidential. Hacks, emulators in mobile-only brackets, teaming, or falsified winner screenshots result in immediate disqualification and permanent leaderboard removal.
            </p>
          </section>
        </article>
      )}
    </div>
  );
}
